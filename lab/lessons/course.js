/* TamAir Research Lab: the course map. One source of truth for lesson files, titles and order.
   Used by every lesson (course path at the top, prev/next links) and by the Dashboard.
   'day' is the internal id (localStorage key tamair-day<day>, <body data-day>); 'name'/'label' are what Justin sees.
   The vectors lesson was added later, so it has id 20 but is shown as Day 0, between the Reference and Day 1. */
window.COURSE_NAME = c => c.name || (c.ref ? "Reference" : "Day " + c.day);
window.COURSE_LABEL = c => c.label || (c.ref ? "Ref" : String(c.day));
window.COURSE = [
  { day: 0,  file: "Reference_Notation_Units.html", screens: 23, title: "Notation, units, vectors & constants", short: "Reference", ref: true, label: "Ref", name: "Reference" },
  { day: 20, file: "Day00_Vectors.html", screens: 23,            title: "Vectors: the language of direction", short: "Vectors", label: "0", name: "Day 0" },
  { day: 1,  file: "Day01_Stick_to_Force.html", screens: 23,     title: "From stick to force",                       short: "Systems" },
  { day: 2,  file: "Day02_Vectors_Radio_Sensors.html", screens: 23, title: "Vectors, your radio and your sensors",   short: "Vectors & sensors" },
  { day: 3,  file: "Day03_Calculus_of_Motion.html", screens: 23, title: "Calculus of motion: your first simulation", short: "Motion & simulation" },
  { day: 4,  file: "Day04_Lift_Drag_Stall.html", screens: 23,    title: "Lift, drag and stall",                      short: "Aerodynamics" },
  { day: 5,  file: "Day05_Rotation_Stability.html", screens: 23, title: "Rotation, balance and stability",           short: "Stability" },
  { day: 6,  file: "Day06_Feedback_PID.html", screens: 23,       title: "Feedback control and PID",                  short: "Control" },
  { day: 7,  file: "Day07_Three_Flights.html", screens: 22,      title: "Investigating the three flights",           short: "Investigation" },
  { day: 8,  file: "Day08_Propulsion_Energy.html", screens: 23,  title: "Batteries, motors and propellers",          short: "Propulsion & energy" },
  { day: 9,  file: "Day09_Hover_vs_Cruise_VTOL.html", screens: 23, title: "Hovering vs cruising: VTOL and sustainable flight", short: "VTOL" },
  { day: 10, file: "Day10_Aerial_Imaging.html", screens: 23,     title: "The physics of aerial photos",              short: "Imaging" },
  { day: 11, file: "Day11_How_AI_Learns.html", screens: 23,      title: "How AI learns to see trash",                short: "AI" },
  { day: 12, file: "Day12_Hazard_Priority.html", screens: 23,    title: "Which debris matters most?",                short: "Risk" },
  { day: 13, file: "Day13_Integrated_Mission.html", screens: 23, title: "The integrated mission",                    short: "Mission" },
  { day: 14, file: "Day14_Verify_Validate_Reflect.html", screens: 23, title: "Verify, validate, reflect",            short: "Synthesis" }
];
