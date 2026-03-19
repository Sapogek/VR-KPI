
function deg2rad(angle) {
    return angle * Math.PI / 180;
}

function Vertex(p) {
    this.p         = p;
    this.normal    = [];
    this.triangles = [];
}

function Triangle(v0, v1, v2) {
    this.v0 = v0;
    this.v1 = v1;
    this.v2 = v2;
}


function Model(name) {
    this.name          = name;
    this.iVertexBuffer = gl.createBuffer();
    this.iIndexBuffer  = gl.createBuffer();
    this.count         = 0;

    this.BufferData = function(vertices, indices) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STREAM_DRAW);
        gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(shProgram.iAttribVertex);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STREAM_DRAW);

        this.count = indices.length;
    };

    this.Draw = function() {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexBuffer);
        gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(shProgram.iAttribVertex);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuffer);
        gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    };

    this.DrawWireframe = function() {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexBuffer);
        gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(shProgram.iAttribVertex);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuffer);
        const sizeOfUint16 = 2;
        for (let p = 0; p < this.count; p += 3) {
            gl.drawElements(gl.LINE_LOOP, 3, gl.UNSIGNED_SHORT, p * sizeOfUint16);
        }
    };
}

//  x = (e^(m·u) + e^(p·u)·cos v)·cos u
//  y = (e^(m·u) + e^(p·u)·cos v)·sin u
//  z =  e^(p·u)·sin v

function CreateSurfaceData(data) {
    const p    = 0.05;
    const m    = 0.05;
    const numU = 60;
    const numV = 30;
    const uMax = 4.0 * Math.PI;
    const vMax = 2.0 * Math.PI;

    function getPoint(u, v) {
        const expP_U = Math.exp(p * u);
        const expM_U = Math.exp(m * u);
        const factor = expM_U + expP_U * Math.cos(v);
        const x = factor * Math.cos(u);
        const y = factor * Math.sin(u);
        const z = expP_U  * Math.sin(v);
        return [x * 0.1, y * 0.1, z * 0.1];
    }

    const vertices  = [];
    const triangles = [];

    for (let i = 0; i <= numU; i++) {
        const u = (i / numU) * uMax;
        for (let j = 0; j <= numV; j++) {
            const v = (j / numV) * vMax;
            vertices.push(new Vertex(getPoint(u, v)));
        }
    }

    for (let i = 0; i < numU; i++) {
        for (let j = 0; j < numV; j++) {
            const v0 = i       * (numV + 1) + j;
            const v1 = v0 + 1;
            const v2 = (i + 1) * (numV + 1) + j;
            const v3 = v2 + 1;
            triangles.push(new Triangle(v0, v2, v1));
            triangles.push(new Triangle(v1, v2, v3));
        }
    }

    data.verticesF32 = new Float32Array(vertices.length * 3);
    for (let i = 0; i < vertices.length; i++) {
        data.verticesF32[i * 3 + 0] = vertices[i].p[0];
        data.verticesF32[i * 3 + 1] = vertices[i].p[1];
        data.verticesF32[i * 3 + 2] = vertices[i].p[2];
    }

    data.indicesU16 = new Uint16Array(triangles.length * 3);
    for (let i = 0; i < triangles.length; i++) {
        data.indicesU16[i * 3 + 0] = triangles[i].v0;
        data.indicesU16[i * 3 + 1] = triangles[i].v1;
        data.indicesU16[i * 3 + 2] = triangles[i].v2;
    }
}