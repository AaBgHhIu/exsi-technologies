/**
 * EXSi Technologies — Central Course Catalog Configuration
 *
 * EDIT HERE to update any course details:
 * - Titles, descriptions, fees, duration, batch timings
 * - Level, prerequisites, syllabus modules and topics
 *
 * Changes made here automatically update:
 * 1. Homepage course cards (/ and /#courses)
 * 2. Courses catalog page (/courses)
 * 3. Individual course detail pages (/courses/[slug])
 * 4. Course registration section (/courses/[slug]#register-section)
 */

export interface CourseModule {
  module: string;
  topics: string[];
}

export interface Course {
  slug: string;
  title: string;
  subtitle?: string;
  icon: string;
  image: string;
  shortDesc: string;
  fullDesc: string;
  duration: string;
  mode: string;
  fee: string;
  batchStart: string;
  level: string;
  enquiryOnly: boolean;
  prerequisites: string;
  highlights: string[];
  syllabus: CourseModule[];
}

export const courses: Course[] = [
  {
    slug: "verilog-hdl-rtl-design",
    icon: "⌁",
    image: "/images/grid-eda.jpg",
    title: "Practical Verilog HDL & RTL Design",
    subtitle: "From Digital Fundamentals to Real-World Hardware Design",
    shortDesc:
      "Turn your digital electronics knowledge into practical hardware design skills.",
    fullDesc:
      "Learn how digital systems are designed, described, simulated, and verified through a practical, project-oriented learning experience. This course takes you beyond Verilog syntax. It introduces you to the semiconductor industry and the different stages involved in digital chip development, builds your understanding of digital logic and RTL design, and guides you through developing and verifying a functional digital hardware module. Through interactive sessions, hands-on coding challenges, simulation exercises, and team-based project development, you will gain practical exposure to the way digital hardware engineers approach real design problems.",
    duration: "4 weeks",
    mode: "Live online",
    fee: "₹1,000",
    batchStart: "Jan 1",
    level: "",
    enquiryOnly: false,
    prerequisites: "Basic knowledge of digital electronics is helpful, but the course begins by revisiting the essential digital design concepts required for the learning journey. Suitable for B.Tech / B.E. students in ECE or EEE and learners from related engineering disciplines.",
    highlights: [
      "Semiconductor industry roles and the complete chip development lifecycle",
      "Combinational and sequential digital design fundamentals",
      "Synthesizable Verilog HDL, RTL modules, and finite state machines",
      "Testbenches, RTL simulation, waveform analysis, and debugging",
      "Guided protocol-based communication controller development",
      "Application-based team project, documentation, and technical demonstration",
      "Practical experience with Icarus Verilog, Verilator, and GTKWave",
    ],
    syllabus: [
      {
        module: "Module 1: Semiconductor Industry and the Chip Development Lifecycle",
        topics: [
          "Semiconductor industry overview and stages from design concept to fabrication",
          "RTL design, verification, physical design, FPGA, and embedded systems",
          "Engineering roles, career opportunities, and required technical skills",
          "How to begin a VLSI career and build the right foundations",
        ],
      },
      {
        module: "Module 2: Digital Design Fundamentals",
        topics: [
          "Digital logic, combinational logic, and sequential logic fundamentals",
          "Multiplexers, decoders, flip-flops, counters, and shift registers",
          "Translating hardware requirements into digital structures",
          "Revisiting essential concepts for practical RTL development",
        ],
      },
      {
        module: "Module 3: Verilog HDL and Synthesizable RTL",
        topics: [
          "Verilog data types, operators, procedural blocks, and design structures",
          "Combinational and sequential RTL module development",
          "Mealy and Moore finite state machine implementation",
          "Synthesizable coding practices and common Verilog design mistakes",
        ],
      },
      {
        module: "Module 4: RTL Simulation and Verification",
        topics: [
          "Icarus Verilog, Verilator, and GTKWave",
          "Writing testbenches and generating simulation stimulus",
          "Compiling, simulating, debugging, and analysing waveform behaviour",
          "Systematic verification techniques for identifying functional errors",
        ],
      },
      {
        module: "Module 5: Hands-On Coding and Interactive Design",
        topics: [
          "Interactive design challenges and small RTL implementation exercises",
          "Practical Verilog coding and simulation sessions",
          "Debugging activities that identify errors and explain their causes",
          "Code review, design feedback, and structured technical improvement",
        ],
      },
      {
        module: "Module 6: Guided Hardware IP Development",
        topics: [
          "Understand a protocol-based digital communication interface",
          "Translate a hardware specification into a structured RTL architecture",
          "Implement control logic, clock generation, and data transfer operations",
          "Simulate, debug, verify, and review the complete communication controller",
        ],
      },
      {
        module: "Module 7: Application-Based Team Project",
        topics: [
          "Convert application requirements into a structured hardware specification",
          "Collaborate on RTL architecture and implementation",
          "Create testbenches and verify the design through simulation",
          "Document and present design decisions and verification results",
        ],
      },
      {
        module: "Tools and Technologies",
        topics: [
          "Verilog HDL for RTL implementation",
          "Icarus Verilog for compiling and simulating hardware designs",
          "Verilator for linting and simulation workflows",
          "GTKWave for waveform inspection and debugging",
        ],
      },
      {
        module: "Learning Outcomes and Practical Skills",
        topics: [
          "Explain the semiconductor design lifecycle and major engineering roles",
          "Write combinational and sequential RTL and implement finite state machines",
          "Develop testbenches and analyse digital simulation waveforms",
          "Translate specifications into hardware logic and verify functional behaviour",
          "Debug RTL systematically and document a complete hardware project",
        ],
      },
      {
        module: "Who Should Attend",
        topics: [
          "B.Tech / B.E. Electronics and Communication Engineering students",
          "Electrical and Electronics Engineering students interested in digital hardware",
          "Learners from related engineering disciplines exploring VLSI and RTL design",
          "Beginners and learners with basic Verilog knowledge seeking hands-on experience",
        ],
      },
    ],
  },
];

/**
 * Helper to get a single course by its slug
 */
export function getCourseBySlug(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}
