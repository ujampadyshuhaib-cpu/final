function normalizeText(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFC").trim();
}

function isValidText(value, minimum, maximum) {
  return typeof value === "string"
    && value.length >= minimum
    && value.length <= maximum
    && !/[\u0000-\u001f\u007f]/.test(value);
}

function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

module.exports = { normalizeText, isValidText, escapeLikePattern };
