export const skillIcons:Record<string,string> = {
  "cypress": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M20 5a10 10 0 1 0 0 14\"/><text x=\"12.5\" y=\"15.2\" fill=\"currentColor\" stroke=\"none\" font-size=\"12\" text-anchor=\"middle\" font-weight=\"720\">cy</text></svg>",
  "pytest": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M2 5h20M5 2h6M5 8v11m5-11v14m5-14v8m5-8v5\" stroke-width=\"2.8\"/></svg>",
  "postman": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m5 19 9-12 3 3-12 9Zm9-12 4-1-1 4M8 15l-2-2 6-4M16 11l-2 5-2-2\"/></svg>",
  "jira": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path fill=\"currentColor\" stroke=\"none\" d=\"M5 2h13a4 4 0 0 1 4 4v13a6 6 0 0 1-6-6V8h-5a6 6 0 0 1-6-6ZM2 9h9a4 4 0 0 1 4 4v9a6 6 0 0 1-6-6v-1H8a6 6 0 0 1-6-6ZM2 16h6v6a6 6 0 0 1-6-6Z\"/></svg>",
  "flutter": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path fill=\"currentColor\" stroke=\"none\" d=\"M2 12 12.5 1H20L6 16zm5 5 7-7h7l-7 7 6 6h-7z\"/></svg>",
  "javascript": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"2\" width=\"20\" height=\"20\" rx=\"2\"/><text x=\"13\" y=\"18\" text-anchor=\"middle\" fill=\"currentColor\" stroke=\"none\" font-size=\"11\" font-weight=\"760\">JS</text></svg>",
  "git": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\" transform=\"rotate(45 12 12)\"/><path d=\"M7 6l10 9M11 10v7\"/><g fill=\"currentColor\" stroke=\"none\"><circle cx=\"11\" cy=\"10\" r=\"2\"/><circle cx=\"16.5\" cy=\"15\" r=\"2\"/><circle cx=\"11\" cy=\"17\" r=\"2\"/></g></svg>",
  "docker": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M2 13h15q2 0 2-2l3 1-2 2c-3 7-16 8-18-1zM4 10h1m3 0h1m3 0h1m3 0h1M8 7h1m3 0h1m0-3h-1\" stroke-width=\"2.2\"/></svg>",
  "python": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M12 2c-5 0-5 1-5 5h6M7 7H5c-4 0-4 10 0 10h2v-2c0-2 1-3 3-3h4c2 0 3-1 3-3V6c0-3-1-4-5-4Zm0 20c5 0 5-1 5-5h-6m6 0h2c4 0 4-10 0-10h-2M7 17v1c0 3 1 4 5 4M10 4.8h.2m3.8 14.4h.2\"/></svg>",
  "sql": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><ellipse cx=\"12\" cy=\"5.5\" rx=\"8\" ry=\"3.5\"/><path d=\"M4 5.5v13c0 4.7 16 4.7 16 0v-13M4 12c0 4.7 16 4.7 16 0\"/></svg>",
  "sheets": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 2h11l5 5v15H4zM14 2v6h6M7.5 11h9v7h-9zm4.5 0v7m-4.5-3.5h9\"/></svg>",
  "tableau": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M12 8v8m-4-4h8M12 1v4m-2-2h4m-2 16v4m-2-2h4M1 12h4m-2-2v4m16-2h4m-2-2v4M6 4v4M4 6h4m10-2v4m-2-2h4M6 16v4m-2-2h4m10-2v4m-2-2h4\"/></svg>",
  "code": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18\"/></svg>",
  "systems": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M12 17v4M7 21h10\"/></svg>",
  "network": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><rect x=\"9\" y=\"2\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"2\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"16\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><path d=\"M12 8v4m-7 4v-4h14v4\"/></svg>"
};
export const defaultSkills = [
  {"id": "cypress", "name": "Cypress", "icon": "cypress", "use": "UI automation", "note": "At ASAL, I wrote custom Cypress commands for browser steps that came up in more than one test.", "visible": true},
  {"id": "pytest", "name": "Pytest", "icon": "pytest", "use": "API automation", "note": "I wrote Python tests to check how an API responded to a request, including the status code and the data it returned.", "visible": true},
  {"id": "postman", "name": "Postman", "icon": "postman", "use": "API testing", "note": "I used Postman to send requests, inspect response bodies and check that the HTTP status matched the expected result.", "visible": true},
  {"id": "jira", "name": "Jira", "icon": "jira", "use": "Bug reporting", "note": "I document the steps to reproduce a defect, what I expected, what happened instead and how severe the issue is.", "visible": true},
  {"id": "flutter", "name": "Flutter", "icon": "flutter", "use": "Dental clinic", "note": "I used Flutter to build the clinic screens. What staff could see and do depended on their role.", "visible": true},
  {"id": "javascript", "name": "JavaScript", "icon": "javascript", "use": "Nursery storefront", "note": "I built the Arabic catalogue and cart in JavaScript. The last step turns the selected plants and quantities into a WhatsApp order.", "visible": true},
  {"id": "git", "name": "Git", "icon": "git", "use": "Version control", "note": "I use Git and GitHub to track changes across the projects I maintain, including this portfolio.", "visible": true},
  {"id": "docker", "name": "Docker", "icon": "docker", "use": "Testing environments", "note": "During my QA training, I learned how Docker and Jenkins fit into a team’s build and test process.", "visible": true},
  {"id": "python", "name": "Python", "icon": "python", "use": "Test scripts", "note": "I used Python with Pytest to write automated checks during my QA training at ASAL.", "visible": true},
  {"id": "sql", "name": "SQL", "icon": "sql", "use": "Clinic database", "note": "I designed the relationships between tables in Oracle and used SQL to check that the API returned the right patient records.", "visible": true},
  {"id": "sheets", "name": "Sheets", "icon": "sheets", "use": "Retail automation", "note": "I use Google Apps Script to combine sales, targets and inventory into a weekly report in Google Sheets.", "visible": true},
  {"id": "tableau", "name": "Tableau", "icon": "tableau", "use": "Merchandising", "note": "I use Tableau to review sales and stock by style and check the figures that go into retail reports.", "visible": true}
];
