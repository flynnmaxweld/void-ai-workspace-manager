
import { useEffect, useState } from "react";
import { classifyTab } from "./utils/classifyTabs";
import { detectDuplicates } from "./utils/detectDuplicates";
import {
  calculateFocusScore,
  getChaosLevel
} from "./utils/detectChaos";

export default function App() {

  const [groupedTabs, setGroupedTabs] = useState({});
  const [duplicates, setDuplicates] = useState([]);

  const [workspaceName, setWorkspaceName] = useState("");
  const [savedWorkspaces, setSavedWorkspaces] = useState([]);

  const [focusScore, setFocusScore] = useState(100);
  const [chaosLevel, setChaosLevel] = useState("Low");

  const [closedTabs, setClosedTabs] = useState([]);

  const [searchQuery, setSearchQuery] = useState("");

  const [aiSuggestionsEnabled, setAiSuggestionsEnabled] =
    useState(true);

  const [shortcutsEnabled, setShortcutsEnabled] =
    useState(true);

  const [analytics, setAnalytics] = useState({
    tabsOpened: 0,
    focusSessions: 0,
    distractionsClosed: 0,
    categoryUsage: {}
  });

  useEffect(() => {

    loadTabs();
    loadWorkspaces();
    loadAnalytics();

    const interval =
      setInterval(autoSaveSession, 10000);

    chrome.tabs.onCreated.addListener(loadTabs);
    chrome.tabs.onRemoved.addListener(loadTabs);
    chrome.tabs.onUpdated.addListener(loadTabs);

    function handleKeyboardShortcuts(event) {

      if (!shortcutsEnabled) return;

      if (
        event.altKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "f"
      ) {
        activateFocusMode();
      }

      if (
        event.altKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "o"
      ) {
        createChromeGroups();
      }

    }

    window.addEventListener(
      "keydown",
      handleKeyboardShortcuts
    );

    return () => {

      clearInterval(interval);

      chrome.tabs.onCreated.removeListener(loadTabs);
      chrome.tabs.onRemoved.removeListener(loadTabs);
      chrome.tabs.onUpdated.removeListener(loadTabs);

      window.removeEventListener(
        "keydown",
        handleKeyboardShortcuts
      );

    };

  }, [shortcutsEnabled]);

  function loadTabs() {

    chrome.tabs.query({}, (tabs) => {

      const groups = {};

      tabs.forEach((tab) => {

        if (!tab.url) return;

        if (
          tab.url.startsWith("chrome://") ||
          tab.url.startsWith("edge://")
        ) {
          return;
        }

        const category =
          classifyTab(tab.url);

        if (!groups[category]) {
          groups[category] = [];
        }

        groups[category].push(tab);

      });

      setGroupedTabs(groups);

      const duplicateTabs =
        detectDuplicates(tabs);

      setDuplicates(duplicateTabs);

      const score =
        calculateFocusScore(tabs);

      setFocusScore(score);

      setChaosLevel(
        getChaosLevel(score)
      );

      const updatedAnalytics = {

        ...analytics,

        tabsOpened: tabs.length,

        categoryUsage: {}

      };

      tabs.forEach((tab) => {

        const category =
          classifyTab(tab.url || "");

        updatedAnalytics.categoryUsage[category] =
          (updatedAnalytics.categoryUsage[category] || 0) + 1;

      });

      setAnalytics(updatedAnalytics);

      chrome.storage.local.set({
        voidAnalytics: updatedAnalytics
      });

    });

  }

  function loadAnalytics() {

    chrome.storage.local.get(
      ["voidAnalytics"],

      (result) => {

        if (result.voidAnalytics) {
          setAnalytics(result.voidAnalytics);
        }

      }
    );

  }

  function switchToTab(tabId) {

    chrome.tabs.get(tabId, (tab) => {

      if (chrome.runtime.lastError || !tab) {
        return;
      }

      chrome.windows.update(
        tab.windowId,
        { focused: true },
        () => {

          chrome.tabs.update(
            tabId,
            { active: true }
          );

        }
      );

    });

  }

  function closeDuplicates() {

    const duplicateIds =
      duplicates
        .map((tab) => tab.id)
        .filter(Boolean);

    if (duplicateIds.length === 0) {
      return;
    }

    chrome.tabs.remove(duplicateIds, () => {
      loadTabs();
    });

  }

  function saveWorkspace() {

    if (!workspaceName.trim()) return;

    chrome.tabs.query({}, (tabs) => {

      const workspace = {
        name: workspaceName,
        tabs: tabs.map((tab) => ({
          url: tab.url
        }))
      };

      chrome.storage.local.get(
        ["voidWorkspaces"],
        (result) => {

          const existing =
            result.voidWorkspaces || [];

          const updated = [
            ...existing,
            workspace
          ];

          chrome.storage.local.set(
            { voidWorkspaces: updated },
            () => {

              setWorkspaceName("");
              loadWorkspaces();

            }
          );

        }
      );

    });

  }

  function loadWorkspaces() {

    chrome.storage.local.get(
      ["voidWorkspaces"],
      (result) => {

        setSavedWorkspaces(
          result.voidWorkspaces || []
        );

      }
    );

  }

  function restoreWorkspace(workspace) {

    workspace.tabs.forEach((tab) => {

      if (!tab.url) return;

      chrome.tabs.create({
        url: tab.url
      });

    });

  }

  function activateFocusMode() {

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

      setClosedTabs(distractingTabs);

      const updatedAnalytics = {

        ...analytics,

        focusSessions:
          analytics.focusSessions + 1,

        distractionsClosed:
          analytics.distractionsClosed +
          distractingTabs.length

      };

      setAnalytics(updatedAnalytics);

      chrome.storage.local.set({
        voidAnalytics: updatedAnalytics
      });

      const tabIds =
        distractingTabs
          .map((tab) => tab.id)
          .filter(Boolean);

      chrome.tabs.remove(tabIds, () => {
        loadTabs();
      });

    });

  }

  function restoreClosedTabs() {

    closedTabs.forEach((tab) => {

      if (!tab.url) return;

      chrome.tabs.create({
        url: tab.url
      });

    });

    setClosedTabs([]);

  }

  function createChromeGroups() {

    chrome.tabs.query({}, (tabs) => {

      const categoryGroups = {};

      tabs.forEach((tab) => {

        if (!tab.url) return;

        if (
          tab.url.startsWith("chrome://") ||
          tab.url.startsWith("edge://") ||
          tab.pinned
        ) {
          return;
        }

        const category =
          classifyTab(tab.url);

        if (!categoryGroups[category]) {
          categoryGroups[category] = [];
        }

        categoryGroups[category].push(tab.id);

      });

      Object.entries(categoryGroups).forEach(
        ([category, tabIds]) => {

          if (tabIds.length < 2) return;

          chrome.tabs.group(
            { tabIds },

            (groupId) => {

              chrome.tabGroups.update(
                groupId,
                {
                  title: category,
                  collapsed: false
                }
              );

            }
          );

        }
      );

    });

  }

  function autoSaveSession() {

    chrome.tabs.query({}, (tabs) => {

      const session = tabs.map((tab) => ({
        url: tab.url
      }));

      chrome.storage.local.set({
        autoSavedSession: session
      });

    });

  }

  function restoreLastSession() {

    chrome.storage.local.get(
      ["autoSavedSession"],

      (result) => {

        const session =
          result.autoSavedSession || [];

        session.forEach((tab) => {

          if (!tab.url) return;

          chrome.tabs.create({
            url: tab.url
          });

        });

      }
    );

  }

  function getAISuggestion() {

    if (!aiSuggestionsEnabled) {
      return "AI Suggestions Disabled";
    }

    if (focusScore < 40) {
      return "Too many distractions open";
    }

    if (analytics.focusSessions > 5) {
      return "Strong productivity session";
    }

    if (analytics.tabsOpened > 40) {
      return "Consider cleaning tabs";
    }

    return "Workflow looks balanced";

  }

  return (

    <div className="bg-[#0b0b0f] text-white w-[380px] p-3 text-sm">

      {/* HEADER */}

      <div className="flex items-center justify-between mb-3">

        <div>

          <h1 className="text-lg font-semibold">
            VOID
          </h1>

          <p className="text-[10px] text-gray-500">
            AI Workspace Manager
          </p>

        </div>

        <span className="text-xs bg-[#16161d] px-2 py-1 rounded-lg text-gray-300">
          {focusScore}% Focus
        </span>

      </div>

      {/* SEARCH */}

      <input
        type="text"
        placeholder="Search tabs..."
        value={searchQuery}
        onChange={(e) =>
          setSearchQuery(e.target.value)
        }
        className="w-full bg-[#16161d] rounded-lg px-3 py-2 text-xs outline-none mb-3"
      />

      {/* ANALYTICS */}

      <div className="flex gap-2 overflow-x-auto mb-3 text-xs">

        <div className="bg-[#111827] px-3 py-2 rounded-lg whitespace-nowrap">
          {analytics.tabsOpened} Tabs
        </div>

        <div className="bg-[#1e293b] px-3 py-2 rounded-lg whitespace-nowrap">
          {analytics.focusSessions} Focus
        </div>

        <div className="bg-[#3f1d2e] px-3 py-2 rounded-lg whitespace-nowrap">
          {analytics.distractionsClosed} Closed
        </div>

        <div className="bg-[#1f2937] px-3 py-2 rounded-lg whitespace-nowrap">
          {chaosLevel} Chaos
        </div>

      </div>

      {/* AI SUGGESTION */}

      <div className="bg-[#16161d] rounded-lg px-3 py-2 mb-3">

        <p className="text-[10px] text-gray-500 mb-1">
          AI Suggestion
        </p>

        <p className="text-xs">
          {getAISuggestion()}
        </p>

      </div>

      {/* TOGGLES */}

      <div className="flex gap-2 mb-3">

        <button
          onClick={() =>
            setShortcutsEnabled(
              !shortcutsEnabled
            )
          }
          className={`px-3 py-2 rounded-lg text-xs ${
            shortcutsEnabled
              ? "bg-[#14532d]"
              : "bg-[#16161d]"
          }`}
        >
          Shortcuts
        </button>

        <button
          onClick={() =>
            setAiSuggestionsEnabled(
              !aiSuggestionsEnabled
            )
          }
          className={`px-3 py-2 rounded-lg text-xs ${
            aiSuggestionsEnabled
              ? "bg-[#312e81]"
              : "bg-[#16161d]"
          }`}
        >
          AI
        </button>

      </div>

      {/* ACTIONS */}

      <div className="flex gap-2 flex-wrap mb-3">

        {duplicates.length > 0 && (

          <button
            onClick={closeDuplicates}
            className="bg-red-500 px-3 py-1.5 rounded-lg text-xs"
          >
            Clean
          </button>

        )}

        <button
          onClick={createChromeGroups}
          className="bg-blue-600 px-3 py-1.5 rounded-lg text-xs"
        >
          Organize
        </button>

        <button
          onClick={activateFocusMode}
          className="bg-green-600 px-3 py-1.5 rounded-lg text-xs"
        >
          Focus
        </button>

        <button
          onClick={restoreLastSession}
          className="bg-purple-600 px-3 py-1.5 rounded-lg text-xs"
        >
          Session
        </button>

        {closedTabs.length > 0 && (

          <button
            onClick={restoreClosedTabs}
            className="bg-yellow-600 px-3 py-1.5 rounded-lg text-xs"
          >
            Restore
          </button>

        )}

      </div>

      {/* WORKSPACE SAVE */}

      <div className="flex gap-2 mb-3">

        <input
          type="text"
          placeholder="Workspace"
          value={workspaceName}
          onChange={(e) =>
            setWorkspaceName(e.target.value)
          }
          className="flex-1 bg-[#16161d] rounded-lg px-3 py-2 text-xs outline-none"
        />

        <button
          onClick={saveWorkspace}
          className="bg-white text-black px-3 rounded-lg text-xs"
        >
          Save
        </button>

      </div>

      {/* WORKSPACES */}

      {savedWorkspaces.length > 0 && (

        <div className="flex gap-2 overflow-x-auto mb-4 pb-1">

          {savedWorkspaces.map((workspace, index) => (

            <button
              key={index}
              onClick={() =>
                restoreWorkspace(workspace)
              }
              className="bg-[#16161d] px-3 py-2 rounded-lg text-xs whitespace-nowrap hover:bg-[#1d1d26]"
            >

              {workspace.name}

            </button>

          ))}

        </div>

      )}

      {/* TAB LIST */}

      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">

        {Object.entries(groupedTabs).map(([category, tabs]) => (

          <div key={category}>

            <h2 className="text-[10px] uppercase tracking-wider text-gray-500 mb-2">
              {category}
            </h2>

            <div className="space-y-2">

              {tabs
                .filter((tab) => {

                  const query =
                    searchQuery.toLowerCase();

                  const title =
                    tab.title?.toLowerCase() || "";

                  const url =
                    tab.url?.toLowerCase() || "";

                  return (
                    title.includes(query) ||
                    url.includes(query)
                  );

                })
                .map((tab) => (

                  <button
                    key={tab.id}
                    onClick={() =>
                      switchToTab(tab.id)
                    }
                    className="w-full bg-[#16161d] rounded-lg px-3 py-2 text-left hover:bg-[#1d1d26] transition"
                  >

                    <p className="text-xs truncate">
                      {tab.title}
                    </p>

                    <p className="text-[10px] text-gray-500 truncate mt-1">
                      {tab.url}
                    </p>

                  </button>

                ))}

            </div>

          </div>

        ))}

      </div>

    </div>

  );

}

