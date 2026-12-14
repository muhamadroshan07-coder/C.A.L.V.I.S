(() => {
  'use strict';
  const config = window.CALVIS_CONFIG || {};
  const API = String(config.apiBaseUrl || '').replace(/\/$/, '');
  const byId = (id) => document.getElementById(id);
  const state = { mode: 'login', stream: null, challenge: null, samples: [], stepIndex: 0, token: false };
  const instructions = {
    center: 'Look straight at the camera. Keep your face centered.',
    left: 'Turn your head so your nose moves toward the LEFT edge of the video.',
    right: 'Turn your head so your nose moves toward the RIGHT edge of the video.'
  };

  function message(text, kind = '') {
    const el = byId('message');
    el.textContent = text;
    el.className = `message ${kind}`;
  }
  function setMode(mode) {
    state.mode = mode;
    byId('login-tab').classList.toggle('active', mode === 'login');
    byId('enroll-tab').classList.toggle('active', mode === 'enroll');
    byId('login-tab').setAttribute('aria-selected', String(mode === 'login'));
    byId('enroll-tab').setAttribute('aria-selected', String(mode === 'enroll'));
    byId('enrollment-fields').hidden = mode !== 'enroll';
    byId('submit-auth').textContent = mode === 'enroll' ? 'Enroll face and create account' : 'Sign in with face';
    resetChallenge();
    message('');
  }
  function resetChallenge() {
    state.challenge = null;
    state.samples = [];
    state.stepIndex = 0;
    updateChallengeUI();
    byId('submit-auth').disabled = true;
  }
  function updateChallengeUI() {
    const count = state.samples.length;
    byId('step-count').textContent = `${count} / 3`;
    byId('progress-bar').style.width = `${count / 3 * 100}%`;
    const next = state.challenge?.steps[state.stepIndex];
    byId('challenge-instruction').textContent = next ? instructions[next] : 'Start the camera to receive a random movement sequence.';
    byId('capture-frame').disabled = !state.stream || !next;
    byId('capture-frame').textContent = next ? `Capture ${next === 'center' ? 'center' : next} frame` : 'Challenge complete';
    byId('submit-auth').disabled = count !== 3;
  }
  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(`${API}${path}`, { ...options, headers, credentials: 'same-origin', cache: 'no-store' });
    } catch (error) {
      throw new Error('Cannot reach the face-auth server. Check its HTTPS URL and CORS settings.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`);
    return data;
  }
  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera access requires HTTPS and a browser that supports getUserMedia.');
    }
    stopCamera();
    const video = byId('camera');
    state.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
    });
    video.srcObject = state.stream;
    await video.play();
    video.style.display = 'block';
    byId('camera-placeholder').hidden = true;
    video.parentElement.classList.add('active');
    byId('camera-status').textContent = 'Camera is on';
    byId('camera-indicator').textContent = '● LIVE';
    byId('camera-indicator').style.color = 'var(--green)';
    state.challenge = await api('/v1/auth/challenge', { method: 'POST' });
    state.samples = [];
    state.stepIndex = 0;
    updateChallengeUI();
    message('Camera ready. Follow the randomized instructions and capture each step.', 'good');
  }
  function stopCamera() {
    if (state.stream) state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
    const video = byId('camera');
    video.pause();
    video.srcObject = null;
    video.style.display = 'none';
    byId('camera-placeholder').hidden = false;
    video.parentElement.classList.remove('active');
    byId('camera-status').textContent = 'Camera is off';
    byId('camera-indicator').textContent = '● OFF';
    byId('camera-indicator').style.color = 'var(--muted)';
    byId('capture-frame').disabled = true;
  }
  function captureFrame() {
    const step = state.challenge?.steps[state.stepIndex];
    if (!step || !state.stream) return;
    const video = byId('camera');
    if (video.readyState < 2) { message('Camera is still warming up. Try again in a moment.', 'error'); return; }
    const canvas = document.createElement('canvas');
    const width = Math.min(video.videoWidth || 640, 640);
    const height = Math.round(width * (video.videoHeight / video.videoWidth));
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    context.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    state.samples.push({ step, image: dataUrl.split(',', 2)[1] });
    state.stepIndex += 1;
    updateChallengeUI();
    if (state.samples.length === 3) message('All three frames captured. Submit to continue.', 'good');
    else message(`Captured ${step}. Next: ${instructions[state.challenge.steps[state.stepIndex]]}`, 'good');
  }
  async function submitAuth() {
    const username = byId('username').value.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) { message('Enter a username using 3–32 letters, numbers, dots, underscores, or hyphens.', 'error'); return; }
    if (!state.challenge || state.samples.length !== 3) { message('Start a new camera challenge and capture all three frames.', 'error'); return; }
    if (state.mode === 'enroll') {
      if (!byId('consent').checked) { message('Please read and accept the biometric enrollment consent.', 'error'); return; }
      if (byId('enrollment-code').value.length < 12) { message('Enter the enrollment code supplied by the administrator.', 'error'); return; }
    }
    const button = byId('submit-auth');
    button.disabled = true;
    button.textContent = 'Verifying…';
    message('Checking the face challenge securely…');
    const body = { username, challenge_id: state.challenge.challenge_id, samples: state.samples };
    try {
      const result = state.mode === 'enroll'
        ? await api('/v1/auth/enroll', { method: 'POST', body: JSON.stringify({ ...body, enrollment_code: byId('enrollment-code').value, consent: true }) })
        : await api('/v1/auth/login', { method: 'POST', body: JSON.stringify(body) });
      state.token = true;
      stopCamera();
      byId('success-panel').hidden = false;
      byId('delete-face').hidden = false;
      byId('success-title').textContent = state.mode === 'enroll' ? 'Face enrolled' : 'Face verified';
      byId('success-message').textContent = `${username} is authenticated with C.A.L.V.I.S. Face Access.`;
      message('');
      await verifySession(false);
    } catch (error) {
      message(error.message, 'error');
      resetChallenge();
    } finally {
      button.textContent = state.mode === 'enroll' ? 'Enroll face and create account' : 'Sign in with face';
      button.disabled = true;
    }
  }
  async function verifySession(showMessage = true) {
    try {
      const result = await api('/v1/me', { method: 'GET' });
      if (showMessage) message(`Session valid for ${result.username}.`, 'good');
    } catch (error) {
      state.token = false;
      byId('success-panel').hidden = true;
      if (showMessage) message(error.message, 'error');
    }
  }
  async function deleteFace() {
    if (!state.token || !confirm('Delete your enrolled encrypted face template? You will need to enroll again.')) return;
    try {
      await api('/v1/me/face', { method: 'DELETE' });
      state.token = false;
      byId('success-panel').hidden = true;
      byId('delete-face').hidden = true;
      message('Your enrolled face template has been deleted.', 'good');
    } catch (error) { message(error.message, 'error'); }
  }
  async function signOut() {
    try { await api('/v1/auth/logout', { method: 'POST' }); } catch (_) {}
    state.token = false;
    byId('success-panel').hidden = true;
    byId('delete-face').hidden = true;
    resetChallenge();
    message('Signed out.');
  }

  byId('login-tab').addEventListener('click', () => setMode('login'));
  byId('enroll-tab').addEventListener('click', () => setMode('enroll'));
  byId('start-camera').addEventListener('click', async () => {
    byId('start-camera').disabled = true;
    try { await startCamera(); }
    catch (error) { stopCamera(); message(error.message, 'error'); }
    finally { byId('start-camera').disabled = false; }
  });
  byId('capture-frame').addEventListener('click', captureFrame);
  byId('submit-auth').addEventListener('click', submitAuth);
  byId('verify-session').addEventListener('click', () => verifySession(true));
  byId('open-calvis').addEventListener('click', () => { window.location.assign(config.calvisAppUrl || '/'); });
  byId('delete-face').addEventListener('click', deleteFace);
  byId('sign-out').addEventListener('click', signOut);
  window.addEventListener('pagehide', stopCamera);
  setMode('login');
})();
