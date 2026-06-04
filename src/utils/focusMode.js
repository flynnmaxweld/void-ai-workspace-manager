export function getDistractingTabs(tabs) {

  const distractingSites = [
    "youtube",
    "instagram",
    "twitter",
    "facebook",
    "netflix"
  ];

  return tabs.filter((tab) => {

    const url = tab.url?.toLowerCase() || "";

    return distractingSites.some((site) =>
      url.includes(site)
    );

  });

}