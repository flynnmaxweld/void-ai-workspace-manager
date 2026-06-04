export function classifyTab(url = "") {

  url = url.toLowerCase();

  if (
    url.includes("youtube") ||
    url.includes("netflix") ||
    url.includes("spotify")
  ) {
    return "Entertainment";
  }

  if (
    url.includes("github") ||
    url.includes("stackoverflow") ||
    url.includes("chatgpt")
  ) {
    return "Coding";
  }

  if (
    url.includes("amazon") ||
    url.includes("flipkart") ||
    url.includes("myntra")
  ) {
    return "Shopping";
  }

  if (
    url.includes("linkedin") ||
    url.includes("twitter") ||
    url.includes("instagram")
  ) {
    return "Social";
  }

  if (
    url.includes("coursera") ||
    url.includes("udemy") ||
    url.includes("wikipedia")
  ) {
    return "Study";
  }

  return "Other";
}