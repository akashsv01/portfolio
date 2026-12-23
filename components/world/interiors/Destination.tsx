import type { ReactNode } from "react";
import { Interior } from "./Interior";
import "@/app/project-edition.css";

type Props = {
  place: string;
  night: boolean;
  origin: { x: number; y: number } | null;
  pages: Record<string, ReactNode>;
  onBack: () => void;
};

export default function Destination({ pages, ...props }: Props) {
  return <Interior {...props} content={pages[props.place]} />;
}
