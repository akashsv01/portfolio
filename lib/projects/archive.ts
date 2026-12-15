import type { Project } from "../studies";
export const archive: Project[] = [
  {
    slug: "terp",
    name: "TerpPlanner",
    repo: "Terp-Planner",
    revision: "eb7b412e2b81db4c7355ed772b1c6d9ab3560978",
    path: "backend/agents/orchestrator.py",
    year: 2026,
    demo: "https://terp-planner.vercel.app",
    role: "Solo project",
    domain: "AI agents",
    skills: ["Next.js", "FastAPI", "Claude API", "Render", "Vercel"],
    desc: "Course recommendations for Maryland graduate engineering students, grounded in program requirements and course data.",
    problem:
      "A course can look ideal and still fall outside a degree plan. MAGE students need to weigh requirements alongside the available classes.",
    decision:
      "I gave the assistant tools to look up program and course information. FastAPI separates the agent loop from the data loaders, while a Next.js dashboard presents the resulting plan.",
    contribution:
      "I built the academic planning dashboard, connected the Claude API and deployed the frontend on Vercel and the backend on Render.",
    outcome:
      "Students can ask for course recommendations and inspect them alongside their plan. Students still need to confirm requirements with their program.",
    flow: [
      ["Degree sheets", "Program files supply MAGE requirements."],
      [
        "Course data",
        "Backend tools look up courses and scheduling information.",
      ],
      [
        "Claude",
        "An orchestrator coordinates tool calls and composes a recommendation.",
      ],
      [
        "Plan",
        "The dashboard keeps the suggested courses alongside the student’s plan.",
      ],
    ],
  },
  {
    slug: "phishing",
    name: "Multimodal phishing detection",
    repo: "Phishing-Email-Detection-Multimodal-Deep-Learning",
    revision: "a3fd6c078d6804cf0e7ab6e7a1fa89925e188379",
    path: "src/fusion_models.py",
    year: 2025,
    role: "UMD team",
    domain: "Machine learning",
    skills: ["Python", "PyTorch", "CNNs"],
    desc: "Combining email text and brand imagery to recognize phishing attempts.",
    problem:
      "Familiar branding can make a misleading message look routine. A model that only reads text misses that visual context.",
    decision:
      "Our team separated text and image feature extraction, then combined their representations in a PyTorch fusion model. Training notebooks and the inference script document different parts of the pipeline.",
    contribution:
      "I worked on the team’s multimodal classifier. The training corpus included 76,346 emails and 72,652 brand logos.",
    outcome:
      "Our evaluation reported 99.45% accuracy, 99.4% F1 and 0.999 ROC AUC. These are résumé-reported results on the project dataset. Performance on new traffic remains unknown.",
    flow: [
      ["Inputs", "The dataset pairs email information with brand imagery."],
      ["Features", "Separate models represent textual and visual features."],
      [
        "Fusion",
        "A PyTorch model combines the two representations for classification.",
      ],
      [
        "Evaluation",
        "Accuracy, F1 and ROC AUC summarize the team’s dataset evaluation.",
      ],
    ],
  },
  {
    slug: "healthcare",
    name: "Polyglot healthcare platform",
    repo: "healthcare-management",
    revision: "957efa892e5cf833c32a4b64d2ca0070bd995fc8",
    path: "repositories/neo4j/knowledge_graph_repo.py",
    year: 2026,
    role: "UMD team",
    domain: "Data systems",
    skills: ["Python", "PostgreSQL", "MongoDB", "Neo4j", "Docker"],
    desc: "One command-line interface for patient records, clinical notes and relationships across three databases.",
    problem:
      "A scheduled appointment needs a consistent structure. Notes vary, and connections between records can span many entities. A single workflow has to handle all three.",
    decision:
      "Our Python CLI calls database-specific repositories. PostgreSQL stores structured records, MongoDB handles documents, and Neo4j supports graph queries. Docker Compose starts the services together.",
    contribution:
      "I helped build the containerized data platform and its unified operations as part of a University of Maryland team.",
    outcome:
      "A single command starts the project environment. The CLI exposes operations across all three stores. This was an academic system.",
    flow: [
      ["Start", "Docker Compose provisions the different services together."],
      [
        "Request",
        "The Python CLI presents operations for records, notes and relationships.",
      ],
      [
        "Routing",
        "Repository classes keep SQL, document queries and graph operations separate.",
      ],
      [
        "Result",
        "The CLI returns results through one interface regardless of the store.",
      ],
    ],
  },
  {
    slug: "snaptask",
    name: "SnapTask",
    repo: "SnapTask",
    revision: "30eb9bcd338ea84810fde6007d9816a72cd10e32",
    path: "lib/ics.ts",
    year: 2026,
    demo: "https://snaptask-cyan.vercel.app",
    role: "Prototype",
    domain: "Multimodal AI",
    skills: ["Next.js", "TypeScript", "Gemini"],
    desc: "Turning a saved screenshot into an action plan and a calendar file.",
    problem:
      "Saving an event flyer as an image leaves its deadline stranded in the camera roll.",
    decision:
      "The analysis route uses Gemini, a structured schema and separate urgency logic. Calendar serialization runs separately so the model does not have to generate a valid calendar file.",
    contribution:
      "My repository contains the upload, analysis and action interfaces in two commits. The history gives little detail on how work was divided.",
    outcome:
      "The prototype produces a reviewable plan and supports calendar export. Extraction accuracy was not measured.",
    flow: [
      ["Screenshot", "A local preview lets someone check the selected image."],
      [
        "Analysis",
        "The server route requests a structured interpretation from Gemini.",
      ],
      ["Actions", "The interface presents suggested actions and urgency."],
      ["Calendar", "An ICS utility formats calendar information for export."],
    ],
  },
  {
    slug: "poetry",
    name: "Poetry issue analytics",
    repo: "Poetry-Package-Issues-Analytics",
    revision: "7b7990d80b926a715ea531df891b7690b468d78c",
    path: "analysis/contributors_analyzer.py",
    year: 2025,
    role: "Course fork",
    domain: "Developer tools",
    skills: ["Python", "GitHub issues"],
    desc: "Exploring who contributes to Poetry issues and how issues move toward resolution.",
    problem:
      "Issue counts alone hide who participates and which labels are associated with delays.",
    decision:
      "The course team separated data loading, analysis and visualization. Contributor, priority and resolution modules share the same application structure.",
    contribution:
      "I added contributor analysis and visualization work to a fork of the ENPM611 course template.",
    outcome:
      "The analysis makes patterns in contributor activity visible alongside the team’s label and priority views.",
    flow: [
      ["Load", "A common loader prepares issue data."],
      [
        "Analyze",
        "Separate analyzers examine contributors, labels and priority.",
      ],
      [
        "Coordinate",
        "Controllers connect the selected analysis to its presentation.",
      ],
      ["Plot", "Visualizations summarize participation and issue patterns."],
    ],
  },
  {
    slug: "biteright",
    name: "BiteRight",
    repo: "BiteRight",
    revision: "7b2dfcececbc09fc5a8df03284993102481c7d8d",
    path: "component/ImageUpload.tsx",
    year: 2025,
    role: "Hackathon fork",
    domain: "Image understanding",
    skills: ["Next.js", "FastAPI", "Gemini"],
    desc: "A dish photo and dietary preferences become a starting point for checking ingredients.",
    problem:
      "A menu photo may not tell a diner enough to ask the right questions about a dish.",
    decision:
      "The frontend pairs an image with restrictions. The Python service handles the model request and returns information to a separate results view.",
    contribution:
      "I contributed image upload, dietary restriction selection and the results interface to this collaborative hackathon fork.",
    outcome:
      "The demo surfaces possible ingredients for review. It cannot verify ingredients or establish allergy safety.",
    flow: [
      ["Photo", "The upload component collects the dish image."],
      ["Preferences", "The diner selects relevant dietary restrictions."],
      ["Analysis", "FastAPI sends the input to Gemini for interpretation."],
      [
        "Review",
        "A dedicated results screen presents the response for review.",
      ],
    ],
  },
  {
    slug: "movie-mania",
    name: "Movie Mania",
    repo: "Movie-Mania",
    revision: "6b51be26687d2d205ffde17772a99b6241105e2a",
    path: "BookTicket.php",
    year: 2022,
    role: "Early work",
    domain: "Full-stack",
    skills: ["PHP", "MySQL", "PHPMailer"],
    desc: "A cinema booking flow from movie selection to seat reservations.",
    problem:
      "A cinema catalogue and the state of an individual reservation change at different rates.",
    decision:
      "PHP pages separate movie browsing, registration and booking. MySQL stores records and PHPMailer handles email.",
    contribution:
      "My repository documents the booking and registration implementation. The upload history does not establish individual feature ownership.",
    outcome:
      "The project includes a film catalogue, account registration and seat booking. Current deployment and timing improvements are unverified.",
    flow: [
      ["Account", "Registration collects customer details."],
      ["Catalogue", "The listing presents available films."],
      ["Seats", "The customer selects seats for a showing."],
      ["Booking", "The application records a reservation."],
    ],
  },
  {
    slug: "delightful-drips",
    name: "Delightful Drips",
    repo: "Delightful-Drips",
    revision: "8b87417d0ac5002cd3562301788576cca2494cd0",
    path: "Delightful_Drips_Theme_Based_Project_Report.pdf",
    year: 2022,
    role: "Project report",
    domain: "Embedded systems",
    skills: ["IoT", "Soil sensing"],
    desc: "A smart irrigation prototype that uses soil conditions to inform watering.",
    problem:
      "A fixed watering schedule ignores the moisture already in the soil.",
    decision:
      "The project connects soil moisture sensing to irrigation control. The physical feedback loop ties each decision to a measurement.",
    contribution:
      "I published the project report and demonstration in this repository. The individual hardware and software responsibilities are unclear.",
    outcome:
      "The repository preserves the design and video. Firmware, water savings and long-term performance could not be verified.",
    flow: [
      ["Soil", "The soil is the input to the control loop."],
      ["Sensor", "A probe measures moisture."],
      [
        "Control",
        "The project design uses that measurement to decide when water is needed.",
      ],
      ["Irrigation", "Watering changes the conditions for the next reading."],
    ],
  },
  {
    slug: "traffic-signs",
    name: "Traffic sign classifier",
    repo: "Traffic-Signs-Classifier-Using-Neural-Networks",
    revision: "da6df072a29f32a236f673234a659f11b299c136",
    path: "gui.py",
    year: 2021,
    role: "Early work",
    domain: "Computer vision",
    skills: ["TensorFlow", "Keras", "Python", "Tkinter"],
    desc: "A desktop interface for trying a trained traffic sign classifier on a new image.",
    problem:
      "A training notebook is a cumbersome place to inspect a single prediction.",
    decision:
      "The training code uses a convolutional network. A separate Tkinter program opens an image and runs a saved model without redoing training.",
    contribution:
      "My repository contains the training notebook, Python script and desktop interface. The original team split is unverified.",
    outcome:
      "The interface maps a prediction to a sign label. The original accuracy and latency figures have not been reproduced.",
    flow: [
      ["Images", "Labeled road sign examples supply training data."],
      ["Training", "Keras builds and trains the classifier."],
      ["Input", "The desktop program prepares a selected image for the model."],
      ["Label", "The interface shows the predicted sign class."],
    ],
  },
];
