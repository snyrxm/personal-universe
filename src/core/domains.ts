export interface DomainStyle {
  category: string;
  short: string;
  color: string;
  rgb: readonly [number, number, number];
  shape: "circle" | "diamond" | "square" | "ring" | "hex";
  rootId: string;
}

export const DOMAIN_STYLES: readonly DomainStyle[] = [
  {
    category: "Computer Science",
    short: "CS",
    color: "#78B8F5",
    rgb: [0.471, 0.722, 0.961],
    shape: "circle",
    rootId: "computer-science",
  },
  {
    category: "Mathematics and Statistics",
    short: "Math",
    color: "#DDB870",
    rgb: [0.867, 0.722, 0.439],
    shape: "diamond",
    rootId: "mathematics",
  },
  {
    category: "Programming and Tools",
    short: "Tools",
    color: "#ED907C",
    rgb: [0.929, 0.565, 0.486],
    shape: "square",
    rootId: "programming-and-tools",
  },
  {
    category: "Competitive Programming",
    short: "CP",
    color: "#76CDA4",
    rgb: [0.463, 0.804, 0.643],
    shape: "ring",
    rootId: "competitive-programming",
  },
  {
    category: "Projects and Experimentation",
    short: "Projects",
    color: "#BC91EC",
    rgb: [0.737, 0.569, 0.925],
    shape: "hex",
    rootId: "projects-and-experimentation",
  },
];

const BY_CATEGORY = new Map(DOMAIN_STYLES.map((d) => [d.category, d]));

export const DEFAULT_DOMAIN_STYLE: DomainStyle = {
  category: "General",
  short: "Node",
  color: "#F5F5F5",
  rgb: [0.96, 0.96, 0.96],
  shape: "circle",
  rootId: "",
};

export function domainStyleFor(category: string | undefined): DomainStyle {
  if (!category) return DEFAULT_DOMAIN_STYLE;
  return BY_CATEGORY.get(category) ?? DEFAULT_DOMAIN_STYLE;
}
