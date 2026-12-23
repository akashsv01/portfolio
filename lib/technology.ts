/**
 * One record of the technology behind each project, used by the exhibits, the
 * case studies, Recruiter View and ASV.ai. Every entry was checked against the
 * project's source, dependency files or report.
 */
export type Layer =
  | "Frontend"
  | "Backend"
  | "Artificial intelligence"
  | "Machine learning"
  | "Data"
  | "Hardware"
  | "Deployment"
  | "Testing";
export type Tool = { name: string; role: string };
export type Stack = { layer: Layer; tools: Tool[] }[];

/** Artwork in /public/skills. A name without artwork falls back to a drawn symbol. */
const logos: Record<string, string> = {
  Angular: "angular",
  AWS: "amazonwebservices",
  "AWS Lambda": "amazonwebservices",
  Azure: "azure",
  "Azure AI Speech": "azure",
  "Azure Event Hubs": "azure",
  "C++": "cplusplus",
  D3: "d3",
  DigitalOcean: "digitalocean",
  Django: "django",
  Docker: "docker",
  "Docker Compose": "docker",
  ESP8266: "espressif",
  FastAPI: "fastapi",
  Flask: "flask",
  Git: "git",
  Go: "go",
  Java: "java",
  JavaScript: "javascript",
  Jest: "jest",
  JUnit: "junit",
  Kafka: "apachekafka",
  Keras: "keras",
  Kubernetes: "kubernetes",
  LangChain: "langchain",
  Leaflet: "leaflet",
  Matplotlib: "matplotlib",
  MongoDB: "mongodb",
  MQTT: "mqtt",
  MySQL: "mysql",
  Neo4j: "neo4j",
  "Neon PostgreSQL": "neon",
  "Next.js": "nextjs",
  "Node.js": "nodejs",
  NumPy: "numpy",
  pandas: "pandas",
  PHP: "php",
  Playwright: "playwright",
  PostgreSQL: "postgresql",
  Postman: "postman",
  Pydantic: "pydantic",
  pytest: "pytest",
  Pytest: "pytest",
  Python: "python",
  PyTorch: "pytorch",
  "Raspberry Pi": "raspberrypi",
  React: "react",
  Redis: "redis",
  Render: "render",
  "Scikit-learn": "scikitlearn",
  "Spring Boot": "spring",
  SQLAlchemy: "sqlalchemy",
  "Tailwind CSS": "tailwindcss",
  TensorFlow: "tensorflow",
  Terraform: "terraform",
  "Three.js": "threedotjs",
  TypeScript: "typescript",
  Vercel: "vercel",
  Vite: "vite",
  Vitest: "vitest",
  Zod: "zod",
};
export const logoFor = (name: string) => logos[name];

/** Dark single-colour marks that need a light version at night. */
const darkMarks = new Set([
  "amazonwebservices", "apachekafka", "django", "flask", "java", "langchain",
  "mqtt", "mysql", "neo4j", "pandas", "render", "threedotjs", "vercel",
]);
/** A black disc with a white letter: invert both so the letter survives. */
export const logoTone = (logo: string) =>
  logo === "nextjs" ? "disc" : darkMarks.has(logo) ? "dark" : undefined;

const stack = (layers: Partial<Record<Layer, Record<string, string>>>): Stack =>
  Object.entries(layers).map(([layer, tools]) => ({
    layer: layer as Layer,
    tools: Object.entries(tools!).map(([name, role]) => ({ name, role })),
  }));

export const stacks: Record<string, Stack> = {
  "terrapin-events": stack({
    Backend: {
      Django: "Runs the registration API, sign-in and role checks.",
      Python: "Holds the allocation rules and the worker that sends notifications.",
    },
    Data: {
      PostgreSQL: "Locks the event row, so only one request can take the last seat.",
    },
    Deployment: { Docker: "Starts the application, database and worker together." },
    Testing: { pytest: "Checks registration, cancellation and waitlist order." },
  }),
  kickoff: stack({
    Frontend: {
      "Next.js": "Draws the bracket, match pages and fan rooms.",
      TypeScript: "Keeps match and bracket data consistent across the client.",
      Leaflet: "Maps the host cities and stadiums.",
    },
    Backend: {
      FastAPI: "Serves tournament data and runs the scheduled score updates.",
      WebSockets: "Sends chat, scores and simulation progress over one shared gateway.",
      NumPy: "Plays out thousands of possible tournaments for each simulation.",
    },
    "Artificial intelligence": {
      "Language model": "Answers questions using the app’s own tournament records.",
    },
    Data: {
      "Neon PostgreSQL": "Stores fixtures, results, room messages and votes.",
      SQLAlchemy: "Reads and writes those records without blocking other requests.",
    },
    Deployment: {
      Vercel: "Hosts the web client.",
      DigitalOcean: "Hosts the API and its live connections.",
      Docker: "Packages the API for deployment.",
    },
    Testing: { pytest: "Covers the simulator, probability model and fan rooms." },
  }),
  tidewell: stack({
    Frontend: { "Next.js": "Records the check-in and shows the transcript straight away." },
    Backend: {
      FastAPI: "Coordinates transcription, check-ins and follow-up.",
      Twilio: "Sends the text messages and phone calls a parent has agreed to.",
    },
    "Artificial intelligence": {
      "Speech recognition": "Turns the spoken check-in into text.",
      "Language models": "Summarize the day and help answer questions from trusted guidance.",
    },
    Data: { PostgreSQL: "Stores check-ins, moods and contact preferences." },
    Deployment: {
      Vercel: "Hosts the web app.",
      Render: "Hosts the API.",
    },
    Testing: { pytest: "Checks consent, notifications and the urgent symptom rules." },
  }),
  omnipitch: stack({
    Frontend: {
      React: "Runs the match desk, fan view and analyst view.",
      TypeScript: "Shares one definition of events and replay state.",
      "Three.js": "Draws the pitch and plays back each sequence.",
      Vite: "Builds the web client.",
    },
    Backend: {
      FastAPI: "Serves the replay, evidence and commentary.",
      Pydantic: "Rejects match data that doesn’t fit the agreed format.",
    },
    "Artificial intelligence": {
      "Language models": "Write the fan and analyst commentary. Code checks it against the events.",
      "Azure AI Speech": "Reads the commentary aloud in English and Spanish.",
    },
    Data: {
      "Azure Event Hubs": "Carries the simulated match events as they happen.",
      "Microsoft Fabric": "Stores and queries the event stream.",
    },
    Testing: { pytest: "Checks replay sessions, evidence links and commentary." },
  }),
  terp: stack({
    Frontend: {
      "Next.js": "Shows the planner, semester view and degree progress.",
      D3: "Draws how courses and prerequisites connect.",
    },
    Backend: {
      FastAPI: "Runs the planning assistant and its course tools.",
      Redis: "Caches course lookups so repeat questions are quicker.",
    },
    "Artificial intelligence": {
      "Language model": "Works out what a student is asking and explains the plan.",
      "Tool calling": "Lets the assistant check requirements, prerequisites and schedules.",
    },
    Deployment: {
      Vercel: "Hosts the dashboard.",
      Render: "Hosts the API.",
    },
  }),
  phishing: stack({
    "Machine learning": {
      PyTorch: "Trains the text, logo and fusion networks.",
      CNNs: "Pick out patterns in the wording and in brand logos.",
      "Scikit-learn": "Supplies baseline models and the evaluation metrics.",
    },
    Data: {
      Python: "Connects dataset preparation, training and prediction.",
      pandas: "Cleans and joins the email records.",
      BeautifulSoup: "Pulls text and images out of HTML emails.",
    },
  }),
  healthcare: stack({
    Backend: {
      Python: "Powers the command-line interface and the services behind it.",
    },
    Data: {
      PostgreSQL: "Holds patients, appointments and prescriptions, where the fields are fixed and transactions matter.",
      MongoDB: "Holds clinical notes, because one note rarely has the same fields as the next.",
      Neo4j: "Holds links between conditions, medications and patients, which are quicker to follow as a graph.",
    },
    Deployment: { "Docker Compose": "Starts all three databases with one command." },
    Testing: { pytest: "Checks the services that work across databases." },
  }),
  snaptask: stack({
    Frontend: {
      "Next.js": "Handles the upload, review screen and server route.",
      React: "Keeps the checklist interactive.",
      TypeScript: "Shares one task format between the client and server.",
      "Tailwind CSS": "Styles the workspace.",
    },
    "Artificial intelligence": {
      "Multimodal model": "Reads the screenshot and suggests the task details.",
      Zod: "Rejects a model response that doesn’t match the expected fields.",
    },
    Backend: { iCalendar: "Turns a reviewed event into a file any calendar can import." },
    Testing: { Vitest: "Covers dates, urgency and the calendar export." },
  }),
  poetry: stack({
    Data: {
      Python: "Loads the issue history and runs each analysis.",
      pandas: "Groups issues by label, contributor and date.",
      NumPy: "Handles the numerical work behind the comparisons.",
      "GitHub issues": "Supply the records from the Poetry project.",
    },
    "Machine learning": {
      "Scikit-learn": "Estimates resolution time and priority from issue labels.",
    },
    Frontend: { Matplotlib: "Draws the resolution time and contributor charts." },
  }),
  biteright: stack({
    Frontend: {
      "Next.js": "Handles the photo upload, restrictions and results.",
      TypeScript: "Types the results shared by the screens.",
      "Tailwind CSS": "Styles the interface.",
    },
    Backend: { FastAPI: "Finds recipe text and checks it against the diner’s restrictions." },
    "Artificial intelligence": {
      "Multimodal model": "Suggests which dish the photo is likely to show.",
    },
  }),
  "movie-mania": stack({
    Frontend: {
      JavaScript: "Handles the interactive parts of the booking pages.",
      Bootstrap: "Lays out the film listings and forms.",
    },
    Backend: {
      PHP: "Handles registration, listings and bookings.",
      PHPMailer: "Sends email to customers.",
    },
    Data: { MySQL: "Links each customer and seat to one showing." },
  }),
  "delightful-drips": stack({
    Hardware: {
      ESP8266: "Reads the soil moisture probes.",
      "Raspberry Pi": "Decides when to water.",
      MQTT: "Carries each reading from the sensor to the controller.",
    },
  }),
  "traffic-signs": stack({
    "Machine learning": {
      TensorFlow: "Runs the training and prediction.",
      Keras: "Defines the convolutional network.",
      NumPy: "Prepares each image as an array of pixels.",
    },
    Frontend: {
      Tkinter: "Provides the desktop window where you open a photo.",
      Python: "Connects the saved model to the interface.",
    },
  }),
};

export const toolsIn = (slug: string) =>
  (stacks[slug] ?? []).flatMap((group) => group.tools.map((tool) => tool.name));
