
window.startup.onProgress((data) => {

    const percentage = Math.max(
        0,
        Math.min(100, Number(data.progress) || 0)
    );

    document.getElementById("progress").style.width =
        `${percentage}%`;

    document.getElementById("percentage").textContent =
        `${percentage}%`;

    document.getElementById("status").textContent =
        data.message;

    document.getElementById("broker")
        .classList.toggle("online", percentage >= 35);

    document.getElementById("backend")
        .classList.toggle("online", percentage >= 65);

    document.getElementById("frontend")
        .classList.toggle("online", percentage >= 100);

});
