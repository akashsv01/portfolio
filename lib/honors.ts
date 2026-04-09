export type Honor = {
  id: string;
  title: string;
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
    id: "sih",
    title: "National finalist",
    organization: "Smart India Hackathon",
    dateLine: "2022",
    description:
      "Reached the finals during my undergraduate studies at Vasavi.",
    placeholderGradient: "none",
  },
  {
    id: "vce-gold-medal",
    title: "Gold Medal - Academic Excellence",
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
