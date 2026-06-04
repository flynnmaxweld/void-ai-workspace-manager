export function detectDuplicates(tabs) {

  const seen = new Set();
  const duplicates = [];

  tabs.forEach((tab) => {

    if (seen.has(tab.url)) {
      duplicates.push(tab);
    } else {
      seen.add(tab.url);
    }

  });

  return duplicates;
}