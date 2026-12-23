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
    skills: ["Next.js", "FastAPI", "Tool calling", "Render", "Vercel"],
    desc: "A course planner for graduate engineering students at Maryland. I built it to compare AI course recommendations with degree requirements and the class schedule.",
    problem:
      "A course can look ideal and still fall outside a degree plan. Students also need to know when a class is available before they can fit it into a semester.",
    decision:
      "I gave the planning assistant separate tools for degree requirements and course schedules. The FastAPI backend coordinates those lookups, so the recommendation can draw on both sources before it reaches the Next.js dashboard.",
    contribution:
      "I built the planning dashboard, connected the language model to the course tools and deployed the frontend on Vercel and the backend on Render.",
    outcome:
      "Students can review suggestions alongside their plan and take specific questions to their program for confirmation.",
    flow: [
      ["Degree sheets", "The planner reads requirements for the student’s Maryland Applied Graduate Engineering program."],
      [
        "Course data",
        "Backend tools look up courses and scheduling information.",
      ],
      [
        "Advice",
        "The planning assistant uses the lookup results to suggest courses that fit the student’s program.",
      ],
      [
        "Plan",
        "The dashboard keeps the suggested courses alongside the student’s plan.",
      ],
    ],
  },
  {
    slug: "phishing",
    report:"docs/Project_Report.pdf",
    name: "Multimodal phishing detection",
    repo: "Phishing-Email-Detection-Multimodal-Deep-Learning",
    revision: "a3fd6c078d6804cf0e7ab6e7a1fa89925e188379",
    path: "src/fusion_models.py",
    year: 2025,
    role: "UMD team project",
    domain: "Machine learning",
    skills: ["Python", "PyTorch", "CNNs"],
    desc: "A phishing classifier that reads both the words in an email and the logos it displays. Our University of Maryland team trained it to catch messages that borrow familiar branding.",
    problem:
      "Familiar branding can make a misleading message look routine. A model that only reads text misses that visual context.",
    decision:
      "Our team used separate models to extract features from text and images. A PyTorch fusion model combined text, message metadata and available imagery to classify each message.",
    contribution:
      "I led integration and worked on dataset construction, PyTorch fusion and classification of HTML emails. Our training data included 76,346 emails and 72,652 brand logos.",
    outcome: "On the project dataset, the classifier reached 99.45% accuracy, 99.4% F1 and 0.999 ROC AUC. Performance on new email traffic remains unknown.",
    flow: [
      ["Inputs", "The classifier reads message text and metadata, plus brand imagery when available."],
      ["Features", "Each model turns its input into a numerical representation that captures patterns in the text or image."],
      [
        "Fusion",
        "The fusion layer combines both representations so the classifier can weigh visual cues alongside the wording.",
      ],
      [
        "Evaluation",
        "The team compared predictions with the dataset labels and reported accuracy, F1 and ROC AUC.",
      ],
    ],
  },
  {
    slug: "healthcare",
    report:"docs/technical_report.pdf.pdf",
    name: "Polyglot healthcare platform",
    repo: "healthcare-management",
    revision: "957efa892e5cf833c32a4b64d2ca0070bd995fc8",
    path: "repositories/neo4j/knowledge_graph_repo.py",
    year: 2026,
    role: "UMD team project",
    domain: "Data systems",
    skills: ["Python", "PostgreSQL", "MongoDB", "Neo4j", "Docker"],
    desc: "One command-line interface for three kinds of healthcare data. Our team’s Python application routes each request to the database that fits it best.",
    problem:
      "Appointments have a predictable structure, clinical notes vary, and relationships can span many records. Each kind of data calls for a different query.",
    decision:
      "PostgreSQL stores structured records, MongoDB handles documents and Neo4j supports graph queries. Each database has its own repository layer, keeping query details out of the command-line interface.",
    contribution:
      "I set up Docker Compose, built the Python command-line interface and connected workflows that query more than one database.",
    outcome:
      "Docker Compose starts all three databases. The Python interface then lets a user combine clinical notes, appointments and relationships without switching database clients.",
    flow: [
      ["Startup", "Docker Compose starts the database services together."],
      [
        "Request",
        "The Python CLI presents operations for records, notes and relationships.",
      ],
      [
        "Routing",
        "The requested operation determines which repository handles the query. Each repository speaks the language of its database.",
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
    role: "Team project · Prototype",
    domain: "Multimodal AI",
    skills: ["Next.js", "TypeScript", "Multimodal models", "iCalendar"],
    desc: "A task tool for the things you screenshot and forget. It turns each image into tasks you can review and add to your calendar.",
    problem:
      "A screenshot saves the event flyer. It’s easy to forget the deadline when it’s buried in the camera roll.",
    decision:
      "A multimodal model extracts details into a fixed set of fields. Separate code determines urgency and writes the calendar file, so a model response never has to double as a valid calendar entry.",
    contribution:
      "I built the screenshot upload, task checklist and calendar export for SnapTask. Our team finished as a Top 3 finalist at DevFest DC.",
    outcome:
      "The prototype lets people review suggested tasks before exporting an iCalendar file. Extraction accuracy wasn’t measured.",
    flow: [
      ["Preview", "A local preview shows which screenshot will go to the server."],
      [
        "Analysis",
        "The server asks a multimodal model to extract the task details from the image.",
      ],
      ["Tasks", "The review screen lists the suggested actions and how urgent they are."],
      ["Calendar", "A separate formatter writes the event details to an iCalendar file for import."],
    ],
  },
  {
    slug: "poetry",
    name: "Poetry issue analytics",
    repo: "Poetry-Package-Issues-Analytics",
    revision: "7b7990d80b926a715ea531df891b7690b468d78c",
    path: "analysis/contributors_analyzer.py",
    year: 2025,
    role: "Team project · Course fork",
    domain: "Developer tools",
    skills: ["Python", "GitHub issues"],
    desc: "An analysis of GitHub issues for Poetry, a Python package manager. Our course team looked at who contributed and how long different kinds of issues took to resolve.",
    problem:
      "Issue counts alone hide who participates and which labels are associated with delays.",
    decision:
      "Our team used one loader for the issue history and separate analyses for participation, priority and resolution time. That let each view ask a different question of the same records.",
    contribution:
      "I added contributor analysis and visualization work to a fork of the ENPM611 course template.",
    outcome:
      "The charts let readers compare participation and resolution patterns across issue categories. A label alone can’t explain why an individual issue took longer.",
    flow: [
      ["Load", "A shared loader prepares the Poetry issue records for analysis."],
      [
        "Analyze",
        "Separate analyzers examine contributors, labels and priority.",
      ],
      [
        "Organize",
        "A controller passes the results of each analysis to its corresponding view.",
      ],
      ["Plot", "The label chart shows how resolution times vary across categories such as bugs, features and documentation."],
    ],
  },
  {
    slug: "biteright",
    name: "BiteRight",
    repo: "BiteRight",
    revision: "7b2dfcececbc09fc5a8df03284993102481c7d8d",
    path: "component/ImageUpload.tsx",
    year: 2025,
    role: "Team project · Hackathon fork",
    domain: "Image understanding",
    skills: ["Next.js", "FastAPI", "Multimodal models"],
    desc: "A photo check for diners with dietary restrictions. It compares a dish with those restrictions and suggests ingredients worth asking about.",
    problem:
      "A picture might show noodles, vegetables and an egg. It rarely tells you what went into the broth.",
    decision:
      "The Next.js interface sends the photo and dietary restrictions to FastAPI. The backend identifies a likely dish and checks recipe text for potential conflicts.",
    contribution:
      "I worked on the photo upload, dietary restriction controls and results screen in our team’s hackathon fork.",
    outcome:
      "The prototype suggests questions a diner could ask about a dish. It cannot verify ingredients or establish allergy safety.",
    flow: [
      ["Photo", "The upload component collects the dish image."],
      ["Preferences", "The diner selects relevant dietary restrictions."],
      ["Analysis", "The service checks recipe text for the likely dish against the diner’s restrictions."],
      [
        "Review",
        "The results screen lists possible ingredients for the diner to check.",
      ],
    ],
  },
  {
    slug: "movie-mania",
    report:"MTBS_Project_Report_Final.pdf",
    name: "Movie Mania",
    repo: "Movie-Mania",
    revision: "6b51be26687d2d205ffde17772a99b6241105e2a",
    path: "BookTicket.php",
    year: 2021,
    role: "Pair project · Early work",
    domain: "Full-stack",
    skills: ["PHP", "MySQL", "PHPMailer"],
    desc: "A cinema booking app where moviegoers create an account, browse films and reserve seats for a showing. Bakshi Abhinith and I built it at Vasavi College.",
    problem:
      "The same film can play at different times. A booking has to connect a customer and their seats to a specific showing.",
    decision:
      "Separate PHP pages handle registration, film listings and booking. MySQL stores the records, and PHPMailer handles email.",
    contribution:
      "I worked on registration and published the booking app that Bakshi Abhinith and I built at Vasavi College.",
    outcome:
      "The application carries a customer’s seat choices through to a recorded reservation in MySQL.",
    flow: [
      ["Account", "Registration collects customer details."],
      ["Catalogue", "The listing presents available films."],
      ["Seats", "The customer selects seats for a showing."],
      ["Booking", "The application records a reservation."],
    ],
  },
  {
    slug: "delightful-drips",
    report:"Delightful_Drips_Theme_Based_Project_Report.pdf",
    name: "Delightful Drips",
    repo: "Delightful-Drips",
    revision: "8b87417d0ac5002cd3562301788576cca2494cd0",
    path: "Delightful_Drips_Theme_Based_Project_Report.pdf",
    year: 2022,
    role: "Pair project · Project report",
    domain: "Embedded systems",
    skills: ["IoT", "ESP8266", "MQTT", "Raspberry Pi"],
    desc: "An irrigation prototype that waters a plant when its soil is dry. The design uses moisture readings from the pot in place of a fixed schedule.",
    problem:
      "A fixed watering schedule ignores the moisture already in the soil.",
    decision:
      "In our design an ESP8266 publishes soil moisture readings over MQTT. A Raspberry Pi uses the readings to control irrigation.",
    contribution:
      "Bakshi Abhinith and I documented the prototype at Vasavi College. I published our report and video demonstration.",
    outcome:
      "The report and video show the sensor setup. The available material doesn’t include firmware or establish water savings or long-term performance.",
    flow: [
      ["Soil", "Moisture changes as the soil dries out between waterings."],
      ["Sensor", "Probes in the pot take moisture readings near the plant."],
      [
        "Control",
        "The project design uses that measurement to decide when water is needed.",
      ],
      ["Irrigation", "Watering changes the conditions for the next reading."],
    ],
  },
  {
    slug: "traffic-signs",
    report:"PROJECT REPORT__TRAFFIC SIGNS CLASSIFIER.pdf",
    name: "Traffic sign classifier",
    repo: "Traffic-Signs-Classifier-Using-Neural-Networks",
    revision: "da6df072a29f32a236f673234a659f11b299c136",
    path: "gui.py",
    year: 2021,
    role: "Pair project",
    domain: "Computer vision",
    skills: ["TensorFlow", "Keras", "Python", "Tkinter"],
    desc: "A desktop app that recognizes road signs. Open a photo and a neural network predicts which of 43 sign classes it shows.",
    problem:
      "Trying a single photo shouldn’t require opening a training notebook or running the whole experiment again.",
    decision:
      "A convolutional network learns from labeled images in Keras. A separate Tkinter application loads the saved model and prepares each new photo for prediction.",
    contribution:
      "Bakshi Abhinith and I built this together at Vasavi College. I published the training notebook, saved model and desktop application.",
    outcome:
      "The interface resizes each input to 30 × 30 pixels and predicts one of 43 sign classes. We evaluated the design as a classroom project.",
    flow: [
      ["Images", "Labeled road sign examples supply training data."],
      ["Training", "Keras builds and trains the classifier."],
      ["Input", "The desktop program prepares a new image for the saved model."],
      ["Label", "The interface shows the predicted sign class."],
    ],
  },
];
