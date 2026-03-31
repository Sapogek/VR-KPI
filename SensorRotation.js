function getRotationMatrixFromVector(rotationVector) {
    const q1 = rotationVector[0];   
    const q2 = rotationVector[1];  
    const q3 = rotationVector[2];  
    let   q0;                       

    if (rotationVector.length >= 4) {
        q0 = rotationVector[3];
    } else {
        const wSq = 1 - q1 * q1 - q2 * q2 - q3 * q3;
        q0 = (wSq > 0) ? Math.sqrt(wSq) : 0;
    }

    const sq_q1 = 2 * q1 * q1;
    const sq_q2 = 2 * q2 * q2;
    const sq_q3 = 2 * q3 * q3;
    const q1_q2 = 2 * q1 * q2;
    const q3_q0 = 2 * q3 * q0;
    const q1_q3 = 2 * q1 * q3;
    const q2_q0 = 2 * q2 * q0;
    const q2_q3 = 2 * q2 * q3;
    const q1_q0 = 2 * q1 * q0;

    const R = new Float32Array(16);
    R[0]  = 1 - sq_q2 - sq_q3;
    R[1]  = q1_q2 - q3_q0;
    R[2]  = q1_q3 + q2_q0;
    R[3]  = 0.0;
    R[4]  = q1_q2 + q3_q0;
    R[5]  = 1 - sq_q1 - sq_q3;
    R[6]  = q2_q3 - q1_q0;
    R[7]  = 0.0;
    R[8]  = q1_q3 - q2_q0;
    R[9]  = q2_q3 + q1_q0;
    R[10] = 1 - sq_q1 - sq_q2;
    R[11] = 0.0;
    R[12] = 0.0;
    R[13] = 0.0;
    R[14] = 0.0;
    R[15] = 1.0;

    return transposeMatrix4(R);
}

function transposeMatrix4(m) {
    return new Float32Array([
        m[0], m[4], m[8],  m[12],
        m[1], m[5], m[9],  m[13],
        m[2], m[6], m[10], m[14],
        m[3], m[7], m[11], m[15]
    ]);
}