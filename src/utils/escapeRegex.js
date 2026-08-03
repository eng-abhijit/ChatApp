// Escapes user input before it's interpolated into a $regex, so search
// input can't be used to build an expensive/catastrophic-backtracking
// pattern or match unintended characters.
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
