"""First-install local broker provisioning; never copies development secrets."""
import os, secrets, socket, subprocess, ipaddress
from pathlib import Path
from datetime import datetime, timedelta, timezone
from cryptography import x509
from cryptography.x509.oid import NameOID, ExtendedKeyUsageOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa

def main():
    root=Path(os.environ['BLINOVA_DATA_ROOT']); broker=root/'broker'; certs=broker/'certs'; env=root/'backend'/'.env'
    required=[env,broker/'passwd',certs/'ca.crt',certs/'server.crt',certs/'server.key',root/'device-setup.txt']
    if all(p.is_file() for p in required): return
    if env.exists(): raise RuntimeError('Incomplete existing configuration; restore missing files before restarting.')
    certs.mkdir(parents=True,exist_ok=True); env.parent.mkdir(parents=True,exist_ok=True)
    ips={ipaddress.ip_address('127.0.0.1')}
    try:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as sock:
            sock.connect(('192.0.2.1',9)); ips.add(ipaddress.ip_address(sock.getsockname()[0]))
    except OSError: pass
    now=datetime.now(timezone.utc)
    ca=rsa.generate_private_key(public_exponent=65537,key_size=2048); server=rsa.generate_private_key(public_exponent=65537,key_size=2048)
    name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'BLINOVA Local CA')]); sn=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'BLINOVA Broker')])
    def base(subject,issuer,key,days):
        return x509.CertificateBuilder().subject_name(subject).issuer_name(issuer).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-timedelta(days=1)).not_valid_after(now+timedelta(days=days))
    ca_cert=base(name,name,ca,3650).add_extension(x509.BasicConstraints(ca=True,path_length=0),True).add_extension(x509.KeyUsage(False,False,False,False,False,True,True,False,False),True).add_extension(x509.SubjectKeyIdentifier.from_public_key(ca.public_key()),False).sign(ca,hashes.SHA256())
    cert=base(sn,name,server,825).add_extension(x509.BasicConstraints(ca=False,path_length=None),True).add_extension(x509.KeyUsage(True,False,True,False,False,False,False,False,False),True).add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]),False).add_extension(x509.SubjectAlternativeName([x509.IPAddress(ip) for ip in sorted(ips)]+[x509.DNSName('localhost')]),False).add_extension(x509.SubjectKeyIdentifier.from_public_key(server.public_key()),False).add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key(ca.public_key()),False).sign(ca,hashes.SHA256())
    (certs/'ca.crt').write_bytes(ca_cert.public_bytes(serialization.Encoding.PEM)); (certs/'server.crt').write_bytes(cert.public_bytes(serialization.Encoding.PEM)); (certs/'server.key').write_bytes(server.private_bytes(serialization.Encoding.PEM,serialization.PrivateFormat.TraditionalOpenSSL,serialization.NoEncryption()))
    password=secrets.token_urlsafe(24); exe=Path(os.environ['BLINOVA_MOSQUITTO']).with_name('mosquitto_passwd.exe')
    result=subprocess.run([str(exe),'-b','-c',str(broker/'passwd'),'blinova',password],capture_output=True)
    if result.returncode: raise RuntimeError('mosquitto_passwd failed')
    (root/'device-setup.txt').write_text('PRIVATE - do not publish\nBroker IP candidates: '+', '.join(str(i) for i in sorted(ips) if not i.is_loopback)+'\nPort: 8883\nUsername: blinova\nPassword: '+password+'\nCA: broker/certs/ca.crt\nUpdate ESP32 WiFi, broker IP, credentials and CA before connecting.\n')
    env.write_text('MQTT_HOST=127.0.0.1\nMQTT_PORT=8883\nMQTT_USERNAME=blinova\nMQTT_PASSWORD='+password+'\n')
if __name__=='__main__': main()
