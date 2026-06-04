chrome.runtime.onMessage.addListener(
  (message, sender, sendResponse) => {

    if (message.action === "focus-mode") {

      chrome.tabs.query({}, (tabs) => {

        const distractingSites = [
          "youtube",
          "instagram",
          "twitter",
          "facebook",
          "netflix"
        ];

        const distractingTabs = tabs.filter((tab) => {

          if (!tab.url) return false;

          if (
            tab.url.startsWith("chrome://") ||
            tab.url.startsWith("edge://") ||
            tab.pinned
          ) {
            return false;
          }

          const url =
            tab.url.toLowerCase();

          return distractingSites.some((site) =>
            url.includes(site)
          );

        });

        const tabIds =
          distractingTabs
            .map((tab) => tab.id)
            .filter(Boolean);

        chrome.tabs.remove(tabIds);

        sendResponse({
          success: true,
          closedTabs: distractingTabs
        });

      });

      return true;

    }

  }
);