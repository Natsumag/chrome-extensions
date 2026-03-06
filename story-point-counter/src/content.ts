import { ACTION_GET_STORY_POINTS } from './constants';

declare const JIRA_SP_FIELD: string;

interface SprintApiResponse {
  values: SprintInfo[];
}

interface SprintInfo {
  id: number;
  name: string;
  state: string;
}

interface IssueApiResponse {
  issues: Issue[];
  total: number;
}

interface Issue {
  fields?: Record<string, number | null | undefined>;
}

interface Sprint {
  name: string;
  points: number;
}

interface CollectResult {
  sprints: Sprint[];
}

const BOARD_ID_PATTERN = /\/boards\/(\d+)/;
const EXCLUDED_SPRINT_KEYWORDS = ['ビジネスタスク', 'Backlog'];
const buildSprintListUrl = (domain: string, boardId: string) =>
  `${domain}/rest/agile/1.0/board/${boardId}/sprint?state=active,future&maxResults=50`;
const buildIssueListUrl = (domain: string, sprintId: number, startAt: number) =>
  `${domain}/rest/agile/1.0/sprint/${sprintId}/issue?fields=${JIRA_SP_FIELD}&startAt=${startAt}&maxResults=100`;

async function collectStoryPoints(): Promise<CollectResult> {
  const domain = window.location.origin;

  const boardMatch = window.location.href.match(BOARD_ID_PATTERN);
  const boardId = boardMatch?.[1];
  if (!boardId) {
    throw new Error('Board IDをURLから取得できませんでした');
  }

  const sprintsRes = await fetch(buildSprintListUrl(domain, boardId));
  if (!sprintsRes.ok) {
    throw new Error(`スプリント取得失敗: ${sprintsRes.status}`);
  }
  const sprintsData: SprintApiResponse = await sprintsRes.json();

  const sprints: Sprint[] = [];
  for (const sprint of sprintsData.values) {
    if (EXCLUDED_SPRINT_KEYWORDS.some((kw) => sprint.name.includes(kw))) {
      continue;
    }

    let total = 0;
    let startAt = 0;
    while (true) {
      const issuesRes = await fetch(buildIssueListUrl(domain, sprint.id, startAt));
      if (!issuesRes.ok) {
        break;
      }
      const issuesData: IssueApiResponse = await issuesRes.json();

      for (const issue of issuesData.issues) {
        const sp = issue.fields?.[JIRA_SP_FIELD];
        if (typeof sp === 'number') {
          total += sp;
        }
      }

      startAt += issuesData.issues.length;
      if (startAt >= issuesData.total) {
        break;
      }
    }

    sprints.push({ name: sprint.name, points: total });
  }

  return { sprints };
}

// popup.tsからのメッセージを受信
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === ACTION_GET_STORY_POINTS) {
    collectStoryPoints()
      .then((result) => sendResponse({ success: true, data: result }))
      .catch((e) => sendResponse({ success: false, error: (e as Error).message }));
    return true;
  }
  return true;
});
