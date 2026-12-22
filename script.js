
const video = document.getElementById("sourceVideo");
const output = document.getElementById("asciiOutput");
const upload = document.getElementById("videoUpload");
const playPauseBtn = document.getElementById("playPauseBtn");

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d", {
    willReadFrequently: true
});

const ASCII_CHARS =
    " .'`^\":,;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

// Performance settings
const DESKTOP_COLUMNS = 150;
const MOBILE_COLUMNS = 150;
const FRAME_INTERVAL = 50; // Approximately 12 FPS

let isPlaying = true;
let animationId = null;
let lastFrameTime = 0;

// Color palette
function getColor(brightness) {
    if (brightness < 75) return "#006b25";
    if (brightness < 145) return "#00c83a";
    if (brightness < 205) return "#39ff14";
    return "#d7ff70";
}

function getBrightness(r, g, b) {
    let value =
        0.299 * r +
        0.587 * g +
        0.114 * b;

    value = (value - 128) * 1.3 + 128;
    value = Math.max(0, Math.min(255, value));

    return 255 * Math.pow(value / 255, 0.85);
}

function renderASCII(timestamp) {

    if (!isPlaying || video.paused || video.ended) return;

    if (timestamp - lastFrameTime < FRAME_INTERVAL) {
        animationId = requestAnimationFrame(renderASCII);
        return;
    }

    lastFrameTime = timestamp;

    if (!video.videoWidth || !video.videoHeight) {
        animationId = requestAnimationFrame(renderASCII);
        return;
    }

    const isMobile = window.innerWidth <= 768;

    const columns = isMobile
        ? MOBILE_COLUMNS
        : DESKTOP_COLUMNS;

    // Preserve video aspect ratio and compensate for
    // the taller shape of monospace characters.
    const fontSize = isMobile ? 3 : 5;
    const charWidth = fontSize * 0.6;
    const charHeight = fontSize;

    const rows = Math.max(1, Math.floor(
        columns *
        (video.videoHeight / video.videoWidth) *
        (charWidth / charHeight)
    ));

    canvas.width = columns;
    canvas.height = rows;

    ctx.drawImage(video, 0, 0, columns, rows);

    const pixels = ctx.getImageData(
        0, 0, columns, rows
    ).data;

    let result = "";
    let previousColor = "";

    for (let i = 0; i < pixels.length; i += 4) {

        const brightness = getBrightness(
            pixels[i],
            pixels[i + 1],
            pixels[i + 2]
        );

        const charIndex = Math.floor(
            (brightness / 255) * (ASCII_CHARS.length - 1)
        );

        const character = ASCII_CHARS[charIndex];

        const color = getColor(brightness);

        if (color !== previousColor) {
            if (previousColor) result += "</span>";
            result += `<span style="color:${color}">`;
            previousColor = color;
        }

        if (character === "&") result += "&amp;";
        else if (character === "<") result += "&lt;";
        else if (character === ">") result += "&gt;";
        else result += character;

        if ((i / 4 + 1) % columns === 0) {
            result += "\n";
        }
    }

    if (previousColor) result += "</span>";

    output.innerHTML = result;

    animationId = requestAnimationFrame(renderASCII);
}

function startRendering() {
    if (animationId) {
        cancelAnimationFrame(animationId);
    }

    isPlaying = true;
    lastFrameTime = 0;

    video.play().catch(() => {});

    playPauseBtn.textContent = "Pause";

    animationId = requestAnimationFrame(renderASCII);
}

playPauseBtn.addEventListener("click", () => {
    if (isPlaying) {
        isPlaying = false;
        video.pause();

        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }

        playPauseBtn.textContent = "Play";
    } else {
        startRendering();
    }
});

upload.addEventListener("change", (event) => {
    const file = event.target.files[0];

    if (!file || !file.type.startsWith("video/")) return;

    const videoURL = URL.createObjectURL(file);

    video.src = videoURL;
    video.load();

    video.onloadeddata = () => {
        startRendering();
    };
});

video.addEventListener("loadeddata", () => {
    startRendering();
});
