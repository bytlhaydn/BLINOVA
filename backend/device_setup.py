import ipaddress, socket, time, threading
import serial
from serial.tools import list_ports
from cryptography import x509
from backend.config import CA_FILE, MQTT_USERNAME, MQTT_PASSWORD, MQTT_PORT, TELEMETRY_TOPIC, COMMAND_TOPIC, ACK_TOPIC
lock = threading.Lock()
def addresses():
    cert=x509.load_pem_x509_certificate(CA_FILE.with_name('server.crt').read_bytes())
    ips=cert.extensions.get_extension_for_class(x509.SubjectAlternativeName).value.get_values_for_type(x509.IPAddress)
    local=set(socket.gethostbyname_ex(socket.gethostname())[2])
    try:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
            s.connect(('192.0.2.1',9)); local.add(s.getsockname()[0])
    except OSError: pass
    return [str(ip) for ip in ips if ip.version==4 and not ip.is_loopback and str(ip) in local]
def ports():
    return [{'port':p.device,'description':p.description} for p in list_ports.comports() if p.vid is not None]
def wait_line(s,prefix,timeout):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        line=s.read_until(b'\n',size=12000).decode('ascii',errors='ignore').strip()
        if line.startswith(prefix): return line
    raise ValueError('BLINOVA device did not respond. Check firmware and close Serial Monitor.')
def configure(port,ssid,password,host):
    if host not in addresses(): raise ValueError('No matching local TLS certificate IP. Broker certificate must be renewed.')
    if port not in [p['port'] for p in ports()]: raise ValueError('USB port unavailable')
    if not MQTT_USERNAME or not MQTT_PASSWORD or MQTT_PORT!=8883 or (TELEMETRY_TOPIC,COMMAND_TOPIC,ACK_TOPIC)!=('blinova_iot/telemetry','blinova_iot/command','blinova_iot/ack'): raise ValueError('Unsupported broker configuration')
    if not 1<=len(ssid.encode())<=32 or not (len(password)==0 or 8<=len(password.encode())<=63) or '\x00' in ssid+password: raise ValueError('Invalid Wi-Fi credentials')
    if not lock.acquire(False): raise ValueError('Another setup is running')
    try:
        with serial.Serial(port,115200,timeout=.25,write_timeout=5) as s:
            time.sleep(2); s.reset_input_buffer(); s.write(b'\nBLINOVA_HELLO\n'); s.flush()
            device=wait_line(s,'BLINOVA_DEVICE_V1:',8).split(':',1)[1]
            fields=[ssid,password,host,MQTT_USERNAME,MQTT_PASSWORD,CA_FILE.read_text()]
            s.write(('BLINOVA_CONFIG:'+':'.join(v.encode().hex() for v in fields)+'\n').encode()); s.flush()
            wait_line(s,'BLINOVA_CONFIG_SAVED',12)
            return device
    except serial.SerialException: raise ValueError('USB communication failed. Close other serial applications.') from None
    finally: lock.release()
