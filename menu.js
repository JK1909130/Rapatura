//------------------------------------------------------
// Load sounds
//------------------------------------------------------
const hoverSound = document.getElementById("hoverSound");
const clickSound = document.getElementById("clickSound");
const playClickSound = document.getElementById("playClickSound");


//------------------------------------------------------
// SKIP BUTTON → go to main screen immediately
//------------------------------------------------------
document.getElementById("skipBtn").addEventListener("click", () => {
    window.location.href = "index.html";
});


//------------------------------------------------------
// Volume should follow slider
//------------------------------------------------------
hoverSound.volume = 0.5;
clickSound.volume = 0.6;

document.getElementById("volumeBtn").addEventListener("click", () => {
    const panel = document.getElementById("volumePanel");
    panel.style.display = panel.style.display === "block" ? "none" : "block";
});

document.getElementById("volumeSlider").addEventListener("input", (event) => {
    const volume = event.target.value;

    document.querySelectorAll("audio").forEach(audio => {
        audio.volume = volume;
    });
});


//------------------------------------------------------
// Button mouse proximity glow
//------------------------------------------------------
document.addEventListener("mousemove", (e) => {
    const buttons = document.querySelectorAll(".menu-btn");

    buttons.forEach(btn => {
        const rect = btn.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 45) {
            btn.classList.add("glow");
        } else {
            btn.classList.remove("glow");
        }
    });
});


//------------------------------------------------------
// Button sounds
//------------------------------------------------------
const buttons = document.querySelectorAll(".menu-btn");

buttons.forEach(btn => {
    // Hover sound
    btn.addEventListener("mouseenter", () => {
        hoverSound.currentTime = 0;
        hoverSound.play();
    });

    // Click sound
    btn.addEventListener("click", () => {

        // START BUTTON — special cinematic
        if (btn.id === "playBtn") {
            playClickSound.currentTime = 0;
            playClickSound.play();

            const lore = document.getElementById("loreOverlay");
            const loreText = document.getElementById("loreText");

            // Fade screen to black
            lore.style.opacity = "1";

            // Enable clicking on skip button NOW
            lore.style.pointerEvents = "auto";

            // Fade-in lore text + skip button
            setTimeout(() => {
                loreText.style.opacity = "1";
                loreText.style.transform = "translateY(0)";
                lore.classList.add("showSkip");
            }, 2000);

            // Auto continue after 60 seconds
            setTimeout(() => {
                window.location.href = "index.html";
            }, 60000);

        } 
        
        // OTHER BUTTONS → normal click sound
        else {
            clickSound.currentTime = 0;
            clickSound.play();
        }
    });
});
