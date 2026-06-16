// src/features/chatbots/create/step1/hooks/useChatbotIdentity.js
//
// Deprecated. The generic `useChatbotForm` in `_shared/forms` replaces
// this hook. Step1Identity now wires `useChatbotForm` directly with an
// Identity-specific `loader` and `hydrate`. Kept as a thin re-export so
// any external import (none in-repo as of this commit) keeps compiling
// — safe to delete once the dust settles.

export { default } from "../../../_shared/forms/useChatbotForm";
