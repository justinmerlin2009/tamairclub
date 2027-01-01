/* TamAir Research Lab: the curriculum as a training program (phases, goals, skills per lesson).
   Used by Curriculum.html. Lesson files and titles stay in course.js. */
window.PHASES = [
  { id: "P1", name: "Foundations", days: [0, 20, 1, 2, 3], why: "The language of engineering: units, vectors, functions, derivatives, integrals, Newton's laws. Also how your plane's command chain works. Everything later is built on this." },
  { id: "P2", name: "Flight physics", days: [4, 5], why: "Why your Lark flies at all: lift, drag, stall, balance and stability. This is where the calculus starts answering real aircraft questions." },
  { id: "P3", name: "Control & investigation", days: [6, 7], why: "How INAV keeps the plane steady, and how to investigate your three 2025 flights like a scientist, without jumping to conclusions." },
  { id: "P4", name: "Energy & aircraft design", days: [8, 9], why: "Where the energy goes: batteries, motors and propellers. When hovering (VTOL) is worth its cost, and how engineers choose between designs." },
  { id: "P5", name: "Sensing & AI", days: [10, 11], why: "How a camera on a drone turns light into pixels, and how AI learns to find trash in those pixels. Also how to measure whether it really works." },
  { id: "P6", name: "Mission & synthesis", days: [12, 13, 14], why: "Put it all together: prioritize hazards, plan an energy-aware survey mission, then verify, validate and reflect on what you know and what still needs real data." }
];
window.COURSE_MAP = {
  0:  { goals: ["Read and write units correctly and check any equation by its units", "Tell scalars from vectors and write each one correctly", "Know where every constant in the course comes from"],
        math: ["SI units & conversions", "Scientific notation", "Radians", "Vector notation (preview)"], physics: ["Units of force, pressure, energy, power"], sim: "none (reference page)" },
  20: { goals: ["Tell vectors from scalars (and from magnitudes and components) in any situation", "Break a vector into components with sine and cosine, and rebuild it with Pythagoras and atan2", "Add, subtract and scale vectors by drawing and by components, and write them in every common notation"],
        math: ["Right-triangle trig (SOH-CAH-TOA)", "Unit circle & atan2", "Vector components & magnitude", "Vector addition & scaling", "Unit vectors", "Dot product (preview)"], physics: ["Scalars vs vectors in flight", "Displacement, velocity, force as vectors", "Wind triangle (first look)", "Net force on the Lark"], sim: "Warm-up · vector helper functions in Python" },
  1:  { goals: ["Trace a stick movement all the way to a force on the tail", "Use dynamic pressure q = ½ρV² and the lift coefficient", "See the chain rule as a product of slopes along the chain"],
        math: ["Functions & composition", "Chain rule", "Derivative of the expo curve"], physics: ["Force as a vector", "Pressure & dynamic pressure", "Torque & rotation (preview)"], sim: "Step 0 · a chain of functions (stick → force)" },
  2:  { goals: ["Work with vectors: components, magnitude, angle, addition", "Explain airspeed vs ground speed with the wind triangle", "Know what each sensor on your flight controller really measures"],
        math: ["Trigonometry & unit circle", "Vectors & components", "Matrix × vector (mixing)", "Derivative as sensitivity"], physics: ["Velocity as a vector", "Pitot tube & barometer (hydrostatics)", "Gyro, accelerometer, GPS, compass"], sim: "Step 1 · a 2D vector toolkit + wind triangle" },
  3:  { goals: ["Connect position, velocity and acceleration through derivatives and integrals", "Use Newton's second law as a differential equation", "Build and test your first time-stepping simulator (Euler's method)"],
        math: ["Derivatives from data", "Riemann sums & integrals", "Differential equations", "Euler's method & convergence", "Separation of variables"], physics: ["Newton's three laws", "Free-body diagrams", "Drag & terminal velocity", "Work, energy, power"], sim: "Step 2 · your first simulator: point mass with drag" },
  4:  { goals: ["Explain lift, drag and stall with the right angles (θ, γ, α)", "Derive stall speed and the minimum-drag speed", "Add aerodynamic forces to your simulator"],
        math: ["Linear & quadratic models", "Small-angle (Taylor) approximation", "Optimization: dD/dV = 0"], physics: ["Four forces as vectors", "Lift equation & lift curve", "Drag polar, induced vs parasite drag", "Power required"], sim: "Step 3 · aerodynamic forces on the point mass" },
  5:  { goals: ["Explain static stability, CG and neutral point", "Solve the damped oscillator and read ω_n and ζ", "Add pitch rotation to your simulator"],
        math: ["Second derivatives", "2nd-order linear ODEs", "Exponentials & oscillations", "Numerical stability"], physics: ["Torque & moment of inertia", "CG, aerodynamic center, static margin", "Damping, short period, phugoid"], sim: "Step 4 · rotation: pitch angle and pitch rate" },
  6:  { goals: ["Explain P, I, D and INAV's PIFF controller", "See how gains, delay and airspeed shape a response", "Put a controller in your simulator's loop"],
        math: ["Error signals", "Integral as running sum", "Finite differences", "Closed-loop ODE"], physics: ["Open vs closed loop", "Saturation & windup", "Control authority ∝ V²"], sim: "Step 5 · a controller in the loop" },
  7:  { goals: ["Separate observations from interpretations", "Build competing hypotheses for the three flights", "Design the tests and data that would decide between them"],
        math: ["Sensitivity & parameter sweeps", "Finite differences"], physics: ["Gain scheduling vs adaptive control", "System identification (intro)"], sim: "Step 6 · scenario runner + parameter sweep" },
  8:  { goals: ["Use current, voltage, power and energy correctly", "Explain batteries (4S vs 6S, LiPo vs Li-ion), motors and props", "Build an energy budget and check a manufacturer claim"],
        math: ["Energy = ∫P dt", "Unit chains", "Power laws", "Rocket equation (separation of variables)"], physics: ["Ohm's law, P = UI", "Battery sag & internal resistance", "Motor torque & KV", "Momentum thrust"], sim: "Step 7 · battery + power model" },
  9:  { goals: ["Derive hover power from momentum theory", "Compare hover and cruise power for a Lark-sized aircraft", "Weigh VTOL designs with a transparent trade study"],
        math: ["Power laws & sensitivity dP/dm", "Weighted scores"], physics: ["Actuator-disk theory", "Disk loading", "Cruise power P = DV", "Transition"], sim: "Step 8 · hover vs cruise mission energy" },
  10: { goals: ["Derive ground sampling distance and field of view", "Predict motion blur from speed and rotation", "Choose altitude and speed to see a bottle"],
        math: ["Similar triangles", "Inverse trig", "Related rates"], physics: ["Light & spectrum", "Pinhole/thin-lens camera", "Exposure, blur, noise", "Reflectance"], sim: "Step 9 · camera model fed by the simulator" },
  11: { goals: ["Explain how a neural network learns with gradient descent", "Measure a detector with IoU, precision, recall, F1", "Plan an honest aerial dataset (no leakage, domain shift)"],
        math: ["Dot product", "Partial derivatives & gradient", "Gradient descent", "Chain rule in networks", "Probability basics"], physics: ["Images as arrays", "Convolution", "Evaluation metrics"], sim: "Step 10 · detection metrics + a tiny learner" },
  12: { goals: ["Keep confidence and hazard as separate quantities", "Build a transparent, adjustable priority score", "Use vectors to measure distance to a creek"],
        math: ["Expected value", "Normalization & weighted sums", "Point-to-segment distance (optimization)", "Exponential decay"], physics: ["Runoff & transport (qualitative)", "Risk matrices"], sim: "Step 11 · hazard-priority scoring" },
  13: { goals: ["Define an objective, decision variables and constraints", "Compare aircraft and inspection strategies on energy and information", "Read a Pareto front and a sensitivity analysis"],
        math: ["Optimization by sweeping", "Pareto front", "Coverage geometry", "Integrals over a mission"], physics: ["Energy per mission", "Survey geometry"], sim: "Step 12 · the integrated mission simulator" },
  14: { goals: ["Tell verification from validation", "Test your simulator and measure Euler's convergence order", "Plan real experiments safely and legally"],
        math: ["Taylor series & error order", "Log-log plots", "RK4 (preview)"], physics: ["Sensitivity analysis", "FAA rules (Part 107, recreational)"], sim: "Step 13 · a verification test suite" }
};
