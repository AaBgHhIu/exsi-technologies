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
    shortDesc:
      "Turn digital electronics knowledge into practical hardware design skills through Verilog, RTL development, simulation, verification, and team projects.",
    fullDesc:
      "This course takes you beyond Verilog syntax. It introduces the semiconductor industry and the stages of digital chip development, builds your understanding of digital logic and RTL design, and guides you through developing and verifying a functional digital hardware module. Through interactive sessions, hands-on coding challenges, simulation exercises, and team-based project development, you will gain practical exposure to how digital hardware engineers approach real design problems.",
    duration: "4 weeks",
    mode: "Live online",
    fee: "₹1,000",
    batchStart: "Jan 1",
    level: "",
    enquiryOnly: false,
    prerequisites: "Basic digital electronics (logic gates, flip-flops, number systems).",
    highlights: [
      "Understanding the semiconductor industry and chip development lifecycle",
      "Combinational and sequential digital design fundamentals",
      "Synthesizable Verilog HDL and finite state machine implementation",
      "RTL simulation, testbenches, waveform analysis, and debugging",
      "Guided digital communication controller development",
      "Application-based team project and technical demonstration",
      "Icarus Verilog, Verilator, and GTKWave practice",
    ],
    syllabus: [
      {
        module: "Module 1: Understanding the Semiconductor Industry",
        topics: [
          "The complete semiconductor and chip development lifecycle",
          "RTL design, verification, physical design, FPGA, and embedded careers",
          "Engineering roles and required technical skills",
          "Career pathways and how to begin in VLSI",
        ],
      },
      {
        module: "Module 2: Digital Design Fundamentals",
        topics: [
          "Foundations of combinational and sequential digital electronics",
          "Multiplexers, decoders, flip-flops, counters, and shift registers",
          "Translating hardware requirements into logic structures",
          "Essential concepts revisited for practical RTL development",
        ],
      },
      {
        module: "Module 3: Verilog HDL and RTL Design",
        topics: [
          "Verilog data types, operators, procedural blocks, and design structures",
          "Combinational and sequential RTL coding",
          "Mealy and Moore finite state machines",
          "Synthesizable RTL practices and common design mistakes",
        ],
      },
      {
        module: "Module 4: RTL Simulation and Verification",
        topics: [
          "Icarus Verilog, Verilator, and GTKWave",
          "Writing testbenches and generating simulation stimulus",
          "Compiling, simulating, and analysing design behaviour",
          "Interpreting waveforms and systematic RTL debugging",
        ],
      },
      {
        module: "Module 5: Guided Digital Communication Controller",
        topics: [
          "Understanding a practical communication interface specification",
          "Architecture planning and control/data path design",
          "RTL implementation, clock generation, and data transfer logic",
          "Simulation, debugging, verification, and final review",
        ],
      },
      {
        module: "Module 6: Application-Based Team Project",
        topics: [
          "Convert requirements into a structured hardware specification",
          "Collaborate on RTL architecture and implementation",
          "Create testbenches and verify the design through simulation",
          "Document and present design decisions and verification results",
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
