'use strict';

let gl;
let surface;
let shProgram;
let spaceball;
let stereoCam;
let bgQuad;
let videoTexture;
let videoElement;
let videoReady = false;

let sensorMatrix   = null;
let sensorSocket   = null;
let sensorActive   = false;

function ShaderProgram(name, program) {
    this.name = name;
    this.prog = program;

    this.iAttribVertex     = -1;
    this.iColor            = -1;
    this.iModelViewMatrix  = -1;
    this.iProjectionMatrix = -1;
    this.iUseTexture       = -1;
    this.iSampler          = -1;
    this.iIsBg             = -1;

    this.Use = function() { gl.useProgram(this.prog); };
}

function BgQuad() {
    this.iVertexBuffer = gl.createBuffer();

    const verts = new Float32Array([
        -1,-1, 0,   1,-1, 0,   1, 1, 0,
        -1,-1, 0,   1, 1, 0,  -1, 1, 0
    ]);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    this.Draw = function() {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexBuffer);
        gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(shProgram.iAttribVertex);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
}

//
function getModelViewMatrix() {
    if (sensorActive && sensorMatrix !== null) {
        return sensorMatrix;
    }
    return spaceball.getViewMatrix();
}


function draw() {
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (videoReady && videoElement.readyState >= videoElement.HAVE_CURRENT_DATA) {
        gl.bindTexture(gl.TEXTURE_2D, videoTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoElement);
    }

    gl.disable(gl.DEPTH_TEST);
    gl.uniform1i(shProgram.iIsBg,       1);
    gl.uniform1i(shProgram.iUseTexture, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, videoTexture);
    gl.uniform1i(shProgram.iSampler, 0);
    const identity = m4.identity();
    gl.uniformMatrix4fv(shProgram.iModelViewMatrix,  false, identity);
    gl.uniformMatrix4fv(shProgram.iProjectionMatrix, false, identity);
    gl.colorMask(true, true, true, true);
    bgQuad.Draw();
    gl.enable(gl.DEPTH_TEST);

    gl.uniform1i(shProgram.iIsBg,       0);
    gl.uniform1i(shProgram.iUseTexture, 0);

    //
    const modelView = getModelViewMatrix();

    const rotateToPointZero    = m4.axisRotation([0.707, 0.707, 0], 0.7);
    const translateToPointZero = m4.translation(0, 0, -10);

    const matrLeft      = stereoCam.calcLeftFrustum();
    const translateLeft = m4.translation(stereoCam.mEyeSeparation / 2, 0, 0);

    let acc0 = m4.multiply(rotateToPointZero, modelView);
    let acc1 = m4.multiply(translateLeft,     acc0);
    let acc2 = m4.multiply(translateToPointZero, acc1);

    gl.uniformMatrix4fv(shProgram.iProjectionMatrix, false, matrLeft);
    gl.uniformMatrix4fv(shProgram.iModelViewMatrix,  false, acc2);

    gl.colorMask(true, false, false, true);
    gl.uniform4fv(shProgram.iColor, [0.35, 0, 0, 1]);
    surface.Draw();
    gl.uniform4fv(shProgram.iColor, [1, 0, 0, 1]);
    surface.DrawWireframe();

    gl.clear(gl.DEPTH_BUFFER_BIT);

    const matrRight      = stereoCam.calcRightFrustum();
    const translateRight = m4.translation(-stereoCam.mEyeSeparation / 2, 0, 0);

    acc0 = m4.multiply(rotateToPointZero, modelView);
    acc1 = m4.multiply(translateRight,    acc0);
    acc2 = m4.multiply(translateToPointZero, acc1);

    gl.uniformMatrix4fv(shProgram.iProjectionMatrix, false, matrRight);
    gl.uniformMatrix4fv(shProgram.iModelViewMatrix,  false, acc2);

    gl.colorMask(false, true, true, true);
    gl.uniform4fv(shProgram.iColor, [0, 0.35, 0.35, 1]);
    surface.Draw();
    gl.uniform4fv(shProgram.iColor, [0, 1, 1, 1]);
    surface.DrawWireframe();

    gl.colorMask(true, true, true, true);
}


async function loadShaderSource() {
    const response = await fetch('./shader.gpu');
    const text     = await response.text();

    const splitMarker = '// Fragment Shader';
    const splitIndex  = text.indexOf(splitMarker);

    const vertSrc = text.substring(0, splitIndex)
                        .replace('// Vertex Shader', '')
                        .trim();

    const fragSrc = text.substring(splitIndex)
                        .replace(splitMarker, '')
                        .trim();

    return { vertSrc, fragSrc };
}

async function initGL() {
    const { vertSrc, fragSrc } = await loadShaderSource();

    const prog = createProgram(gl, vertSrc, fragSrc);

    shProgram = new ShaderProgram('Basic', prog);
    shProgram.Use();

    shProgram.iAttribVertex     = gl.getAttribLocation (prog, 'vertex');
    shProgram.iModelViewMatrix  = gl.getUniformLocation(prog, 'ModelViewMatrix');
    shProgram.iProjectionMatrix = gl.getUniformLocation(prog, 'ProjectionMatrix');
    shProgram.iColor            = gl.getUniformLocation(prog, 'color');
    shProgram.iUseTexture       = gl.getUniformLocation(prog, 'uUseTexture');
    shProgram.iSampler          = gl.getUniformLocation(prog, 'uSampler');
    shProgram.iIsBg             = gl.getUniformLocation(prog, 'uIsBg');

    const data = {};
    CreateSurfaceData(data);
    surface = new Model('Surface');
    surface.BufferData(data.verticesF32, data.indicesU16);

    bgQuad = new BgQuad();

    videoTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, videoTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
                  new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    stereoCam = new StereoCamera(
        2.0,   
        0.7,    
        1.0,    
        40.0,   
        1.0,    
        200.0   
    );

    gl.enable(gl.DEPTH_TEST);
}

function createProgram(gl, vShader, fShader) {
    const vsh = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vsh, vShader);
    gl.compileShader(vsh);
    if (!gl.getShaderParameter(vsh, gl.COMPILE_STATUS))
        throw new Error('Vertex shader: ' + gl.getShaderInfoLog(vsh));

    const fsh = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fsh, fShader);
    gl.compileShader(fsh);
    if (!gl.getShaderParameter(fsh, gl.COMPILE_STATUS))
        throw new Error('Fragment shader: ' + gl.getShaderInfoLog(fsh));

    const prog = gl.createProgram();
    gl.attachShader(prog, vsh);
    gl.attachShader(prog, fsh);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
        throw new Error('Link error: ' + gl.getProgramInfoLog(prog));
    return prog;
}

function initWebcam() {
    videoElement = document.createElement('video');
    videoElement.autoplay   = true;
    videoElement.playsInline = true;

    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            videoElement.srcObject = stream;
            videoElement.addEventListener('canplay', () => { videoReady = true; });
            document.getElementById('cam-status').textContent = '✓ Camera active';
        })
        .catch(err => {
            document.getElementById('cam-status').textContent = '✗ ' + err.message;
        });
}


//
function initSensorWebSocket(host, port) {
    port = port || 8080;

    const url = `ws://${host}:${port}/sensor/connect?type=android.sensor.rotation_vector`;
    setSensorStatus('Connecting to ' + url + ' …');

    try {
        sensorSocket = new WebSocket(url);
    } catch (e) {
        setSensorStatus('WebSocket error: ' + e.message);
        return;
    }

    sensorSocket.onopen = () => {
        setSensorStatus('Sensor connected – tilt your phone!');
        sensorActive = true;
    };

    sensorSocket.onmessage = (event) => {
        console.log("Отримано дані:", event.data);
        try {
        const msg = JSON.parse(event.data);

        if (msg.values && msg.values.length >= 3) {
            sensorMatrix = getRotationMatrixFromVector(msg.values);
            sensorActive = true;
        }
        } catch (e) {
        console.error("Помилка обробки даних сенсора:", e);
            } 
    };

    sensorSocket.onerror = () => {
        setSensorStatus('✗ Connection error');
        sensorActive = false;
        sensorMatrix = null;
    };

    sensorSocket.onclose = () => {
        setSensorStatus('⚠ Sensor disconnected');
        sensorActive = false;
        sensorMatrix = null;
    };
}

function disconnectSensor() {
    if (sensorSocket) {
        sensorSocket.close();
        sensorSocket = null;
    }
    sensorActive = false;
    sensorMatrix = null;
    setSensorStatus('Disconnected');
}

function setSensorStatus(msg) {
    const el = document.getElementById('sensor-status');
    if (el) el.textContent = msg;
}


function initUI() {
    const sliders = [
        { id: 'eyeSep',      label: 'eyeSepVal',  setter: v => stereoCam.setEyeSeparation(v),  unit: ' dm' },
        { id: 'fov',         label: 'fovVal',     setter: v => stereoCam.setFOV(v),            unit: '°'   },
        { id: 'nearClip',    label: 'nearVal',    setter: v => stereoCam.setNearClipping(v),   unit: ' dm' },
        { id: 'convergence', label: 'convVal',    setter: v => stereoCam.setConvergence(v),    unit: ' dm' },
    ];

    sliders.forEach(s => {
        const el  = document.getElementById(s.id);
        const lbl = document.getElementById(s.label);
        if (!el || !lbl) return;
        lbl.textContent = el.value + s.unit;
        el.addEventListener('input', () => {
            lbl.textContent = el.value + s.unit;
            s.setter(el.value);
        });
    });

    // 
    const connectBtn = document.getElementById('sensor-connect');
    const ipInput    = document.getElementById('sensor-ip');
    const portInput  = document.getElementById('sensor-port');

    if (connectBtn) {
        connectBtn.addEventListener('click', () => {
            const ip   = ipInput   ? ipInput.value.trim()   : '';
            const port = portInput ? portInput.value.trim() : '8080';
            if (!ip) {
                setSensorStatus('Enter the phone IP address first');
                return;
            }
            if (sensorSocket) disconnectSensor();
            initSensorWebSocket(ip, port);
        });
    }

    const disconnectBtn = document.getElementById('sensor-disconnect');
    if (disconnectBtn) {
        disconnectBtn.addEventListener('click', disconnectSensor);
    }
}


function startLoop() {
    function loop() {
        draw();
        requestAnimationFrame(loop);
    }
    loop();
}

async function init() {
    let canvas;
    try {
        canvas = document.getElementById('webglcanvas');
        gl = canvas.getContext('webgl');
        if (!gl) throw 'Browser does not support WebGL';
    } catch (e) {
        document.getElementById('canvas-holder').innerHTML =
            '<p>Could not get a WebGL context: ' + e + '</p>';
        return;
    }
    try {
        await initGL();
    } catch (e) {
        document.getElementById('canvas-holder').innerHTML =
            '<p>Could not initialise WebGL: ' + e + '</p>';
        return;
    }

    spaceball = new TrackballRotator(canvas, draw, 0);

    initUI();
    initWebcam();
    startLoop();
}