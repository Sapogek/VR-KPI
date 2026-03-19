function StereoCamera(
    Convergence,
    EyeSeparation,
    AspectRatio,
    FOV,
    NearClippingDistance,
    FarClippingDistance
) {
    this.mConvergence          = Convergence;
    this.mEyeSeparation        = EyeSeparation;
    this.mAspectRatio          = AspectRatio;
    this.mFOV                  = FOV * Math.PI / 180.0;
    this.mNearClippingDistance = NearClippingDistance;
    this.mFarClippingDistance  = FarClippingDistance;

    this._makeFrustum = function(left, right, bottom, top, near, far) {
        const rl = right - left;
        const tb = top   - bottom;
        const fn = far   - near;
        return new Float32Array([
            2*near/rl,       0,            0,             0,
            0,               2*near/tb,    0,             0,
            (right+left)/rl, (top+bottom)/tb, -(far+near)/fn, -1,
            0,               0,           -2*far*near/fn,  0
        ]);
    };

    this.calcLeftFrustum = function() {
        const top    =  this.mNearClippingDistance * Math.tan(this.mFOV / 2);
        const bottom = -top;
        const a      =  this.mAspectRatio * Math.tan(this.mFOV / 2) * this.mConvergence;
        const b      =  a - this.mEyeSeparation / 2;
        const c      =  a + this.mEyeSeparation / 2;
        const left   = -b * this.mNearClippingDistance / this.mConvergence;
        const right  =  c * this.mNearClippingDistance / this.mConvergence;
        return this._makeFrustum(left, right, bottom, top,
                                 this.mNearClippingDistance,
                                 this.mFarClippingDistance);
    };

    this.calcRightFrustum = function() {
        const top    =  this.mNearClippingDistance * Math.tan(this.mFOV / 2);
        const bottom = -top;
        const a      =  this.mAspectRatio * Math.tan(this.mFOV / 2) * this.mConvergence;
        const b      =  a - this.mEyeSeparation / 2;
        const c      =  a + this.mEyeSeparation / 2;
        const left   = -c * this.mNearClippingDistance / this.mConvergence;
        const right  =  b * this.mNearClippingDistance / this.mConvergence;
        return this._makeFrustum(left, right, bottom, top,
                                 this.mNearClippingDistance,
                                 this.mFarClippingDistance);
    };

    this.setEyeSeparation   = function(v) { this.mEyeSeparation          = parseFloat(v); };
    this.setFOV             = function(v) { this.mFOV                    = parseFloat(v) * Math.PI / 180.0; };
    this.setNearClipping    = function(v) { this.mNearClippingDistance   = parseFloat(v); };
    this.setConvergence     = function(v) { this.mConvergence            = parseFloat(v); };
}