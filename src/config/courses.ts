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

export interface CourseContentCard {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface CourseContentTile {
  title: string;
  paragraphs?: string[];
  items?: string[];
  cards?: CourseContentCard[];
  footer?: string;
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
  contentTiles?: CourseContentTile[];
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
    contentTiles: [
      {
        title: "Course Overview",
        paragraphs: [
          "Learn how digital systems are designed, described, simulated, and verified through a practical, project-oriented learning experience.",
          "This course takes you beyond learning Verilog syntax. It introduces you to the semiconductor industry and the different stages involved in digital chip development, builds your understanding of digital logic and RTL design, and guides you through developing and verifying a functional digital hardware module.",
          "Through interactive sessions, hands-on coding challenges, simulation exercises, and team-based project development, you will gain practical exposure to the way digital hardware engineers approach real design problems.",
        ],
      },
      {
        title: "About the Course",
        paragraphs: [
          "The semiconductor industry offers several exciting opportunities in areas such as RTL design, design verification, physical design, FPGA development, and embedded systems. However, understanding how to begin and developing the practical skills required for these fields can be challenging.",
          "This course is designed to bridge that gap.",
          "Starting with an introduction to the semiconductor industry and its engineering roles, you will explore the fundamentals of digital design and learn how to translate hardware requirements into synthesizable Verilog RTL.",
          "You will progressively work with combinational and sequential circuits, understand simulation and waveform analysis, and develop a complete protocol-based digital communication controller as a guided project.",
          "The learning experience concludes with an application-oriented team project where you will apply the concepts you have learned to design, implement, simulate, and verify a digital system.",
        ],
      },
      {
        title: "What Will You Learn?",
        cards: [
          {
            title: "1. Understanding the Semiconductor Industry",
            items: [
              "Explore the semiconductor industry and the complete chip development lifecycle.",
              "Understand the stages involved in taking a chip from design concept to fabrication.",
              "Learn about different engineering roles and career opportunities in VLSI.",
              "Identify the skills and technical knowledge required for different career paths.",
            ],
          },
          {
            title: "2. Digital Design Fundamentals",
            items: [
              "Understand the foundations of digital electronics and logic design.",
              "Learn combinational and sequential logic.",
              "Understand multiplexers, decoders, flip-flops, counters, and shift registers.",
              "Develop the ability to translate logical requirements into hardware structures.",
            ],
          },
          {
            title: "3. Verilog HDL and RTL Design",
            items: [
              "Understand Verilog HDL and its role in digital hardware development.",
              "Learn Verilog data types, operators, procedural blocks, and design structures.",
              "Develop combinational and sequential RTL modules.",
              "Understand finite state machines and their implementation.",
              "Learn synthesizable RTL coding practices and common design mistakes.",
            ],
          },
          {
            title: "4. RTL Simulation and Verification",
            items: [
              "Understand the importance of simulation in digital hardware development.",
              "Develop testbenches to verify RTL functionality.",
              "Learn to compile, simulate, and analyse design behaviour.",
              "Interpret waveforms and identify functional errors.",
              "Apply systematic debugging and verification techniques.",
            ],
          },
          {
            title: "5. Guided Hardware IP Development",
            items: [
              "Understand the architecture and operation of a practical digital communication interface.",
              "Translate a hardware specification into an RTL architecture.",
              "Develop the controller using Verilog HDL.",
              "Implement control logic, clock generation, and data transfer operations.",
              "Simulate, debug, and verify the complete design.",
            ],
          },
          {
            title: "6. Application-Based Team Project",
            items: [
              "Work in a team to solve a digital design problem.",
              "Convert project requirements into a structured hardware specification.",
              "Develop the RTL architecture and implementation.",
              "Create testbenches and verify the design through simulation.",
              "Present and explain your design decisions and verification results.",
            ],
          },
        ],
      },
      {
        title: "Hands-On Learning Experience",
        paragraphs: [
          "This is not a course focused only on presentations and theoretical explanations. You will actively participate in designing, coding, testing, and debugging digital hardware.",
          "Throughout the course, you will experience:",
        ],
        items: [
          "Interactive design challenges: Solve logical problems and implement small RTL modules.",
          "Practical coding sessions: Write and simulate Verilog code during guided sessions.",
          "Debugging activities: Identify design errors and understand why they occur.",
          "Guided IP development: Build a complete digital hardware controller step by step.",
          "Team-based engineering project: Collaborate with other learners to develop an application-oriented digital system.",
          "Design reviews: Explain your architecture, RTL implementation, and verification approach.",
        ],
      },
      {
        title: "Tools and Technologies",
        paragraphs: [
          "You will get practical exposure to tools commonly used in RTL development and simulation.",
        ],
        items: ["Verilog HDL", "Icarus Verilog", "Verilator", "GTKWave"],
        footer:
          "You will learn how to write RTL, run simulations, inspect waveforms, and use verification results to improve your design.",
      },
      {
        title: "What Will You Be Able to Do After This Course?",
        paragraphs: ["By completing the course, you should be able to:"],
        items: [
          "Explain the basic semiconductor design lifecycle and identify major engineering roles.",
          "Understand fundamental digital logic concepts and their hardware implementations.",
          "Write basic combinational and sequential RTL using Verilog HDL.",
          "Design and implement finite state machines and common digital building blocks.",
          "Develop testbenches to verify RTL functionality.",
          "Simulate digital designs and analyse waveform behaviour.",
          "Understand how a hardware specification is translated into an RTL architecture.",
          "Develop and verify a functional digital communication controller.",
          "Collaborate on an application-based digital design project.",
          "Document and explain your RTL design and verification approach.",
        ],
      },
      {
        title: "Who Should Attend?",
        paragraphs: ["This course is suitable for:"],
        items: [
          "B.Tech / B.E. students in Electronics and Communication Engineering.",
          "Electrical and Electronics Engineering students interested in digital hardware design.",
          "Students from related engineering disciplines who want to explore VLSI and RTL design.",
          "Beginners who want to build a foundation in Verilog HDL and practical digital design.",
          "Learners with basic Verilog knowledge who want more hands-on design experience.",
        ],
        footer:
          "Prerequisites: Basic knowledge of digital electronics is helpful, but the course begins by revisiting the essential digital design concepts required for the learning journey.",
      },
      {
        title: "What Will You Build?",
        paragraphs: ["You will work on two major development experiences:"],
        cards: [
          {
            title: "Guided Project",
            paragraphs: [
              "Develop a functional digital communication controller, starting from understanding its specification and architecture through RTL implementation, simulation, debugging, and verification.",
            ],
          },
          {
            title: "Final Team Project",
            paragraphs: [
              "Work collaboratively to design and verify an application-oriented digital system. Each team will develop its own RTL implementation, testbench, and project documentation, followed by a technical demonstration and design explanation.",
            ],
          },
        ],
      },
      {
        title: "Your Learning Outcomes",
        paragraphs: [
          "At the end of this course, you will have more than theoretical knowledge of Verilog HDL. You will have practical experience in:",
        ],
        items: [
          "Writing and understanding synthesizable RTL.",
          "Translating design requirements into hardware logic.",
          "Developing and testing digital modules.",
          "Debugging RTL using simulation waveforms.",
          "Working with a structured hardware development process.",
          "Collaborating on an engineering project.",
        ],
        footer:
          "You will also have project work and technical documentation that can help demonstrate your learning and practical exposure in your academic portfolio or GitHub profile.",
      },
      {
        title: "Start Your RTL Design Journey with EXSi Technologies",
        paragraphs: [
          "Build a strong foundation in digital hardware design, develop practical RTL skills, and take your first steps towards understanding how real-world digital systems are engineered.",
        ],
        items: ["Learn. Design. Simulate. Build."],
        footer: "Join the next batch and begin your journey into RTL design.",
      },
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
