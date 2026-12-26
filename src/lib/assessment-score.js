// Stable positions shared by the questionnaire and the server. Version the
// statistics before changing the meaning or order of questions or answers.
export const answerKeys = ["yes", "partial", "no", "unknown"];
export const questionCount = 10;
export const topicField = (index, key) => "q" + String(index + 1).padStart(2, "0") + "_" + key;

export function scoreModel(codes) {
  if (!Array.isArray(codes) || codes.length !== questionCount ||
      !codes.every(code => Number.isInteger(code) && code >= 0 && code < answerKeys.length)) {
    throw new TypeError("Invalid questionnaire");
  }
  const score = codes.reduce((sum, code) => sum + [2, 1, 0, 0][code], 0);
  const category = codes[0] >= 2 ? "adoption"
    : score <= 8 ? "weak" : score <= 15 ? "improve" : "structured";
  return { score, category };
}
