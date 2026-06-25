// STATE
let extraLivesA = 0;
let extraLivesB = 0;
let countdownTimer = null;
let countdownRemaining = 0;
let lastButtonEventInfo = null;

// Camera + recording state
let backStream = null;
let frontStream = null;
let backRecorder = null;
let frontRecorder = null;
let backChunks = [];
let frontChunks = [];
let backReplayURL = null;
let frontReplayURL = null;
let cameraMode = "back";

// ------------------------------
// SPEECH COUNTDOWN
// ------------------------------
function speak(text) {
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  utter.volume = 1;
  speechSynthesis.speak(utter);
}

function talkCountdown(seconds) {
  let n = seconds;
  speak(n.toString());

  const timer = setInterval(() => {
    n--;

    if (n <= 0) {
      clearInterval(timer);

      const beep = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
      beep.volume = 1;
      beep.play();
      return;
    }

    speak(n.toString());
  }, 1000);
}

// ------------------------------
// CAMERA SETUP
// ------------------------------
async function startBackCamera() {
  try {
    backStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    document.getElementById("cameraBack").srcObject = backStream;
  } catch (e) {}
}

async function startFrontCamera() {
  try {
    frontStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });
    document.getElementById("cameraFront").srcObject = frontStream;
  } catch (e) {}
}

async function initCameras() {
  if (cameraMode === "back" || cameraMode === "both") await startBackCamera();
  if (cameraMode === "front" || cameraMode === "both") await startFrontCamera();
}

initCameras();

// ------------------------------
// DISPLAY HELPERS
// ------------------------------
function updateBars() {
  const maxLives = Math.max(extraLivesA, extraLivesB, 1);
  document.getElementById("extraLivesAText").textContent = extraLivesA;
  document.getElementById("extraLivesBText").textContent = extraLivesB;

  document.getElementById("extraLivesABar").style.width =
    (extraLivesA / maxLives) * 100 + "%";
  document.getElementById("extraLivesBBar").style.width =
    (extraLivesB / maxLives) * 100 + "%";
}

function setCountdownLabel(text) {
  document.getElementById("countdownDisplay").textContent = text;
}

// ------------------------------
// RECORDING
// ------------------------------
function stopRecorder(rec) {
  if (rec && rec.state !== "inactive") rec.stop();
}

function startRecordingForEvent() {
  stopRecorder(backRecorder);
  stopRecorder(frontRecorder);
  backChunks = [];
  frontChunks = [];

  if (backStream && (cameraMode === "back" || cameraMode === "both")) {
    backRecorder = new MediaRecorder(backStream);
    backRecorder.ondataavailable = e => backChunks.push(e.data);
    backRecorder.onstop = () => {
      if (backReplayURL) URL.revokeObjectURL(backReplayURL);
      backReplayURL = URL.createObjectURL(new Blob(backChunks));
    };
    backRecorder.start();
  }

  if (frontStream && (cameraMode === "front" || cameraMode === "both")) {
    frontRecorder = new MediaRecorder(frontStream);
    frontRecorder.ondataavailable = e => frontChunks.push(e.data);
    frontRecorder.onstop = () => {
      if (frontReplayURL) URL.revokeObjectURL(frontReplayURL);
      frontReplayURL = URL.createObjectURL(new Blob(frontChunks));
    };
    frontRecorder.start();
  }
}

// ------------------------------
// HIGHLIGHTS OVERLAY
// ------------------------------
function showHighlightsOverlay() {
  const overlay = document.getElementById("highlightsOverlay");
  const splash = document.getElementById("highlightsSplash");
  const views = document.getElementById("highlightsViews");

  overlay.classList.remove("hidden");
  splash.classList.remove("hidden");
  views.classList.add("hidden");

  setTimeout(() => {
    splash.classList.add("hidden");
    views.classList.remove("hidden");

    const rear = document.getElementById("rearReplay");
    const front = document.getElementById("frontReplay");

    if (backReplayURL) rear.src = backReplayURL;
    if (frontReplayURL) front.src = frontReplayURL;
  }, 1500);
}

function hideHighlightsOverlay() {
  document.getElementById("highlightsOverlay").classList.add("hidden");
}

// ------------------------------
// SETTINGS PANEL
// ------------------------------
function showSettings() {
  document.getElementById("settingsPanel").classList.remove("hidden");
}

function hideSettings() {
  document.getElementById("settingsPanel").classList.add("hidden");
}

function applyCameraMode(mode) {
  cameraMode = mode;

  if (backStream) backStream.getTracks().forEach(t => t.stop());
  if (frontStream) frontStream.getTracks().forEach(t => t.stop());

  backStream = null;
  frontStream = null;

  document.getElementById("cameraBack").srcObject = null;
  document.getElementById("cameraFront").srcObject = null;

  if (mode !== "external") initCameras();
}

// ------------------------------
// ZOOM / SPEED / FULLSCREEN
// ------------------------------
document.querySelectorAll(".speed-btn").forEach(btn => {
  btn.onclick = () => {
    const video = document.getElementById(btn.dataset.target);
    video.playbackRate = parseFloat(btn.dataset.speed);
  };
});

document.querySelectorAll(".zoom-in").forEach(btn => {
  btn.onclick = () => {
    const video = document.getElementById(btn.dataset.target);
    const z = parseFloat(video.dataset.zoom || "1") + 0.25;
    video.dataset.zoom = z;
    video.style.transform = `scale(${z})`;
  };
});

document.querySelectorAll(".zoom-out").forEach(btn => {
  btn.onclick = () => {
    const video = document.getElementById(btn.dataset.target);
    const z = Math.max(1, parseFloat(video.dataset.zoom || "1") - 0.25);
    video.dataset.zoom = z;
    video.style.transform = `scale(${z})`;
  };
});

document.querySelectorAll(".fullscreen-btn").forEach(btn => {
  btn.onclick = () => {
    const video = document.getElementById(btn.dataset.target);
    video.requestFullscreen();
  };
});

// ------------------------------
// BUTTON LOGIC
// ------------------------------
document.getElementById("extraA").onclick = () => {
  extraLivesA++;
  updateBars();
  setCountdownLabel("Extra A");
  talkCountdown(7);
  lastButtonEventInfo = "Extra A";
  startRecordingForEvent();
};

document.getElementById("extraB").onclick = () => {
  extraLivesB++;
  updateBars();
  setCountdownLabel("Extra B");
  talkCountdown(7);
  lastButtonEventInfo = "Extra B";
  startRecordingForEvent();
};

document.getElementById("dropA").onclick = () => {
  if (extraLivesA > 0) extraLivesA--;
  updateBars();
  setCountdownLabel("Drop A");
  talkCountdown(15);
  lastButtonEventInfo = "Drop A";
  startRecordingForEvent();
};

document.getElementById("dropB").onclick = () => {
  if (extraLivesB > 0) extraLivesB--;
  updateBars();
  setCountdownLabel("Drop B");
  talkCountdown(15);
  lastButtonEventInfo = "Drop B";
  startRecordingForEvent();
};

document.getElementById("catch").onclick = () => {
  setCountdownLabel("Catch");
  talkCountdown(5);
  lastButtonEventInfo = "Catch";
  startRecordingForEvent();
};

