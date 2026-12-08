export type WishKind = "birthday" | "happiness" | "career" | "future";

export const wishes: { kind: WishKind; label: string; text: string }[] = [
  { kind: "birthday", label: "Birthday wish", text: "May your mornings begin with something worth smiling about." },
  { kind: "happiness", label: "Health and peace", text: "May you always have good health and a peaceful mind." },
  { kind: "happiness", label: "Happiness", text: "May the people around you keep cheering you on." },
  { kind: "career", label: "Achievement", text: "May your hard work open the doors you've been hoping for." },
  { kind: "career", label: "Career", text: "May your career grow, one confident step at a time." },
  { kind: "future", label: "Believe", text: "And may you never stop trusting yourself." },
  { kind: "future", label: "Future", text: "May every new year bring fresh adventures and happy memories." },
];
