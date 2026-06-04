export function calculateFocusScore(tabs) {

  let score = 100;

  const distractingSites = [
    "youtube",
    "instagram",
    "twitter",
    "facebook",
    "netflix"
  ];

  if (tabs.length > 15) {
    score -= 20;
  }

  if (tabs.length > 30) {
    score -= 30;
  }

  tabs.forEach((tab) => {

    const url = tab.url?.toLowerCase() || "";

    distractingSites.forEach((site) => {

      if (url.includes(site)) {
        score -= 5;
      }

    });

  });

  if (score < 0) {
    score = 0;
  }

  return score;
}

export function getChaosLevel(score) {

  if (score >= 80) {
    return "Low";
  }

  if (score >= 50) {
    return "Medium";
  }

  return "High";
}