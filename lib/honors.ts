export type Honor = {
  id: string;
  title: string;
  link?: string;
  projectSlug?: string;
  organization: string;
  /** Shown in uppercase accent line */
  dateLine: string;
  description: string;
  /**
   * Optional certificate image — place files in `public/awards/` and set e.g. `/awards/gold-medal.png`.
   * If omitted or load fails, a gradient placeholder is shown.
   */
  imageSrc?: string | null;
  /** Fallback when no image */
  placeholderGradient: string;
};

export const honors: Honor[] = [
  {
    id: "devfest-dc",
    organization: "DevFest DC",
    title: "Finalist (Top 3)",
    dateLine: "2026 · Build-a-thon",
    description: "At DevFest DC, our team built five projects in under five hours. One was SnapTask, which turns a screenshot into a checklist you can review and export.",
    projectSlug: "snaptask",
    link: "https://www.linkedin.com/posts/akash-s-vora_devfestdc-buildathon-ai-activity-7500568329888133120-WtQv",
    placeholderGradient: "none",
  },
  {
    id: "microsoft-pl",
    organization: "Microsoft Premier League Hackathon",
    title: "Participant",
    dateLine: "2026 · Inside the Game",
    description: "Tanmayee Maram and I built OmniPitch so fans can replay a match and check the events behind the commentary. I worked on playback, commentary timing and the Spanish interface.",
    projectSlug: "omnipitch",
    link: "https://www.linkedin.com/posts/tanmayee-maram_omnipitch-beyond-the-score-behind-every-activity-7537011207514501120-BbfH",
    placeholderGradient: "none",
  },
  {
    id: "sih",
    title: "National finalist",
    organization: "Smart India Hackathon",
    dateLine: "2022",
    description:
      "I reached the national finals while studying computer science at Vasavi.",
    placeholderGradient: "none",
  },
  {
    id: "vce-gold-medal",
    title: "Gold Medal for Academic Excellence",
    organization: "Vasavi College of Engineering",
    dateLine: "B.E. CSE · Batch 2019–2023",
    description:
      "Graduated with a 9.78/10 GPA in Computer Science Engineering.",
    imageSrc: "/awards/gold-medal.png",
    placeholderGradient:
      "linear-gradient(145deg, rgba(212,175,55,0.25), rgba(0,212,255,0.08))",
  },
  {
    id: "young-leader",
    title: "Young Leader Award",
    organization: "Vasavi College of Engineering",
    dateLine: "2022–23 · CSE",
    description:
      "Awarded by the Department of Computer Science and Engineering.",
    imageSrc: "/awards/young-leader.png",
    placeholderGradient:
      "linear-gradient(145deg, rgba(34,197,94,0.2), rgba(0,212,255,0.1))",
  },
  {
    id: "csi-volunteer",
    title: "Outstanding Student Volunteer",
    organization: "Computer Society of India",
    dateLine: "May 2023 · Hyderabad Chapter",
    description: "Recognized for volunteer work with the Hyderabad chapter.",
    imageSrc: "/awards/csi-volunteer.png",
    placeholderGradient:
      "linear-gradient(145deg, rgba(234,179,8,0.22), rgba(0,212,255,0.08))",
  },
];
