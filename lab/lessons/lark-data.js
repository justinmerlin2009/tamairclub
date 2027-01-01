/* TamAir Research Lab: shared numbers. ONE source for every constant and Lark value used in lessons.
   Each entry: sym (KaTeX), name, kind ("scalar" | "vector magnitude" | "count"), value, unit, base (SI base units),
   tag ("constant" | "mfr" | "manual" | "derived" | "measured" | "assumption" | "unknown"), why (justification).
   Lessons must read values from here (LARK.v("rho0")) instead of typing their own numbers.
   When Justin measures something, change value + tag here and every lesson updates. */
window.LARK = {
  q: {
    /* ---- physical constants ---- */
    g:      { sym: "g", name: "Gravitational acceleration (magnitude)", kind: "vector magnitude", value: 9.81, unit: "m/s²", base: "m·s⁻²", tag: "constant",
              why: "Standard gravity is 9.80665 m/s², rounded to 9.81. It's the magnitude of the gravity vector (written g with an arrow), which points straight down. It varies by under 0.3% across Earth's surface." },
    p0:     { sym: "p_0", name: "Sea-level air pressure (ISA)", kind: "scalar", value: 101325, unit: "Pa", base: "kg·m⁻¹·s⁻²", tag: "constant",
              why: "International Standard Atmosphere (ISA) value at sea level: the agreed 'average day' engineers use to compare aircraft." },
    T0:     { sym: "T_0", name: "Sea-level air temperature (ISA)", kind: "scalar", value: 288.15, unit: "K", base: "K", tag: "constant",
              why: "15 °C = 288.15 K, the ISA sea-level temperature. Kelvin = °C + 273.15. Gas laws need absolute temperature." },
    R_air:  { sym: "R", name: "Specific gas constant of dry air", kind: "scalar", value: 287.05, unit: "J/(kg·K)", base: "m²·s⁻²·K⁻¹", tag: "constant",
              why: "The universal gas constant 8.314 J/(mol·K) divided by air's molar mass 0.028964 kg/mol." },
    rho0:   { sym: "\\rho_0", name: "Sea-level air density (ISA)", kind: "scalar", value: 1.225, unit: "kg/m³", base: "kg·m⁻³", tag: "derived",
              why: "From the ideal-gas law ρ = p/(R·T) = 101325 / (287.05 × 288.15) = 1.225 kg/m³. One cubic meter of air has a mass of about 1.2 kg, roughly a liter bottle of water. Hotter or higher air is less dense." },
    /* ---- Lark geometry (manufacturer) ---- */
    b:      { sym: "b", name: "Wingspan", kind: "scalar", value: 1.29, unit: "m", base: "m", tag: "mfr",
              why: "Flightory Lark product page and manual: 1290 mm." },
    S:      { sym: "S", name: "Wing area", kind: "scalar", value: 0.24, unit: "m²", base: "m²", tag: "manual",
              why: "Lark manual: 24 dm² = 0.24 m² (1 dm = 0.1 m, so 1 dm² = 0.01 m²)." },
    cbar:   { sym: "\\bar c", name: "Mean aerodynamic chord (MAC)", kind: "scalar", value: 0.195, unit: "m", base: "m", tag: "manual",
              why: "Lark manual: 195 mm." },
    AR:     { sym: "AR", name: "Aspect ratio (computed)", kind: "scalar", value: 6.93, unit: "(none)", base: "dimensionless", tag: "derived",
              why: "AR = b²/S = 1.29²/0.24 = 6.93. The manual prints 5.8; the mismatch is an open question (E2)." },
    x_cg:   { sym: "x_{cg}", name: "CG position behind wing leading edge", kind: "scalar", value: 0.066, unit: "m", base: "m", tag: "mfr",
              why: "Flightory: 66 mm from the leading edge." },
    V_opt:  { sym: "V_{opt}", name: "Manufacturer optimal speed range", kind: "scalar", value: [13.9, 16.7], unit: "m/s", base: "m·s⁻¹", tag: "mfr",
              why: "Flightory: 50–60 km/h. Divide km/h by 3.6 to get m/s, because 1 km/h = 1000 m / 3600 s." },
    V:      { sym: "V", name: "Cruise airspeed used in lessons", kind: "vector magnitude", value: 15, unit: "m/s", base: "m·s⁻¹", tag: "assumption",
              why: "Middle of Flightory's 13.9–16.7 m/s range, rounded. It's the magnitude of the air-relative velocity vector (written V-sub-a with an arrow)." },
    /* ---- Lark mass & inertia ---- */
    m:      { sym: "m", name: "Mass (all-up)", kind: "scalar", value: 1.5, unit: "kg", base: "kg", tag: "assumption",
              why: "Flightory's all-up weight (AUW) range is 1.1–3.0 kg. 1.5 kg is a placeholder for a light LiPo build until Justin weighs his Lark." },
    Iyy:    { sym: "I_{yy}", name: "Pitch moment of inertia", kind: "scalar", value: 0.07, unit: "kg·m²", base: "kg·m²", tag: "assumption",
              why: "Estimate I = m·k², with radius of gyration k ≈ 0.22 m (about a quarter of the 0.865 m length): 1.5 × 0.22² ≈ 0.073 kg·m². Order of magnitude only." },
    /* ---- tail ---- */
    St:     { sym: "S_t", name: "Horizontal-tail area (incl. elevator)", kind: "scalar", value: 0.045, unit: "m²", base: "m²", tag: "assumption",
              why: "Rough estimate: span ≈ 0.40 m (the 384 mm stabilizer spar plus tips) × chord ≈ 0.11 m (guessed from photos). Measure it (Day 1 homework)." },
    lt:     { sym: "\\ell_t", name: "Tail arm (CG to tail)", kind: "scalar", value: 0.55, unit: "m", base: "m", tag: "assumption",
              why: "Rough estimate from the 430 mm boom plus the fuselage behind the CG. Measure from the CG to ¼ of the tail chord." },
    ARt:    { sym: "AR_t", name: "Horizontal-tail aspect ratio", kind: "scalar", value: 3.6, unit: "(none)", base: "dimensionless", tag: "derived",
              why: "0.40 m span / 0.11 m chord ≈ 3.6 (from the tail estimates above)." },
    kdelta: { sym: "k_\\delta", name: "Tail lift-coefficient change per degree of elevator", kind: "scalar", value: 0.035, unit: "1/°", base: "per degree", tag: "assumption",
              why: "A thin surface gains about 2π per radian of angle (thin-airfoil theory). A short tail loses some: 2π/(1 + 2/AR_t) ≈ 4.0 per rad ≈ 0.070 per degree. A hinged elevator is only about half as effective as tilting the whole tail (τ ≈ 0.5), giving 0.035 per degree." },
    /* ---- aerodynamics (literature-style assumptions) ---- */
    CLmax:  { sym: "C_{L,max}", name: "Maximum lift coefficient", kind: "scalar", value: 1.1, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "Typical for a thin cambered airfoil like the E193 at small-model Reynolds numbers (about 1.0–1.2). Not measured for the Lark." },
    CD0:    { sym: "C_{D0}", name: "Zero-lift (parasite) drag coefficient", kind: "scalar", value: 0.035, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "Typical for small fixed-wing drones with exposed fuselage, boom and tail (about 0.025–0.05). Not measured." },
    e:      { sym: "e", name: "Oswald efficiency factor", kind: "scalar", value: 0.8, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "Says how close the wing's lift distribution is to the ideal ellipse. 1.0 is perfect; typical small aircraft are 0.7–0.85." },
    /* ---- shared modelling assumptions (Days 8, 9, 13) ---- */
    eta_prop: { sym: "\\eta_p", name: "Propeller efficiency (cruise)", kind: "scalar", value: 0.65, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "Small fixed-pitch propellers convert about 50–75% of shaft power into useful thrust power in cruise. 0.65 is a middle value, not measured." },
    eta_drive: { sym: "\\eta_d", name: "Motor + ESC efficiency", kind: "scalar", value: 0.8, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "A good brushless motor and electronic speed controller (ESC) together lose about 15–25% as heat. 0.8 is a typical value, not measured." },
    FM:     { sym: "FM", name: "Rotor figure of merit (hover)", kind: "scalar", value: 0.6, unit: "(none)", base: "dimensionless", tag: "assumption",
              why: "The ratio of ideal to actual hover power. Small drone rotors measured in a NASA Ames study scored about 0.35–0.53, so 0.6 is optimistic." },
    P_av:   { sym: "P_{av}", name: "Avionics + video power", kind: "scalar", value: 5, unit: "W", base: "kg·m²·s⁻³", tag: "assumption",
              why: "Flight controller, receiver, GPS, servos at cruise and a digital video system together draw roughly a few watts. 5 W is a round estimate, not measured." },
    reserve: { sym: "r", name: "Battery reserve kept for landing", kind: "scalar", value: 0.2, unit: "(fraction)", base: "dimensionless", tag: "assumption",
              why: "A common practice is to land with about 20% of the battery's charge left, which protects the pack and leaves a safety margin." },
    /* ---- propulsion (manufacturer recommendations; Justin's parts unknown) ---- */
    KV:     { sym: "K_V", name: "Motor KV (recommended T-Motor F90)", kind: "scalar", value: 1300, unit: "rpm/V", base: "rev·min⁻¹·V⁻¹", tag: "mfr",
              why: "Flightory recommends the T-Motor F90 1300KV. Justin's actual motor isn't confirmed." },
    Dprop:  { sym: "D_p", name: "Propeller diameter (7 in recommended)", kind: "scalar", value: 0.178, unit: "m", base: "m", tag: "mfr",
              why: "7 inches × 0.0254 m/in = 0.178 m. Flightory recommends 7×4 to 7×6." },
    Vcell_lipo: { sym: "V_{cell}", name: "LiPo cell nominal voltage", kind: "scalar", value: 3.7, unit: "V", base: "kg·m²·s⁻³·A⁻¹", tag: "constant",
              why: "Lithium-polymer chemistry: about 3.7 V nominal, 4.2 V full, about 3.3–3.5 V empty under load." },
    cells:  { sym: "n_s", name: "Cells in series (4S)", kind: "count", value: 4, unit: "(count)", base: "dimensionless", tag: "mfr",
              why: "Flightory recommends 4S (four cells in series). Justin's pack isn't confirmed." },
    I_cruise:{ sym: "I_{cruise}", name: "Manufacturer cruise current", kind: "scalar", value: 4, unit: "A", base: "A", tag: "mfr",
              why: "Flightory: about 4 A average in level flight at about 30% power, on 4S." }
  },
  v(key) { const e = this.q[key]; if (!e) throw new Error("LARK: unknown key " + key); return e.value; }
};
