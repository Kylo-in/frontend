// Re-export the shared chatbot-edit tab primitives so consumers can write
//   import { TabHeader, SectionCard, EmptyState, SavedIndicator } from "../_shared";
// instead of four separate import lines.

export { default as TabHeader }      from "./TabHeader";
export { default as TabFooter }      from "./TabFooter";
export { default as TabBody, LAYOUT } from "./TabBody";
export { default as SectionCard }    from "./SectionCard";
export { default as EmptyState }     from "./EmptyState";
export { default as SavedIndicator } from "./SavedIndicator";
