# MCP tools (Phase 1)

All tools use `readOnlyHint: true`.

## getCapabilities

No inputs. Returns integration version, tool list, granted scopes, pagination limits.

## searchApplications

Filters: `company`, `jobTitle`, `jobUrl`, `status`, `keywords`, `appliedAfter`, `appliedBefore`, `limit`, `offset`.

Returns concise summaries; URL normalized; optional `duplicateOfApplicationId`.

## getApplication

Input: `applicationId`. Returns approved fields including job description and fit summary; **no** `notes`.

## getDashboard

Journey stats, progress facts, status counts, follow-up suggestions (stale applied/interview).

## listResumes

Metadata only (id, name, category, dates).

## getResume

Input: `resumeId`. Requires `huntmode.resumes.read`. Full section content.

## getApplicationDocuments

Input: `applicationId`. Requires `huntmode.resumes.read`. Tailored CV and cover letter text.

## getInterviewPrep

Input: `applicationId`. Sections, scripts, `likelyQuestions`; **no** chat sessions or prep notes.

## listMoments

Optional `limit`. Milestones without private `note` fields.

## getGoals

Goals with completion dates + recent activity snapshot.

### Example snippet (`searchApplications`)

```json
{
  "total": 1,
  "offset": 0,
  "limit": 20,
  "applications": [
    {
      "id": "abc",
      "company": "Nutanix",
      "role": "Staff Engineer",
      "status": "interview",
      "jobUrl": "https://example.com/job",
      "normalizedJobUrl": "https://example.com/job",
      "appliedAt": "2025-11-01T00:00:00.000Z",
      "duplicateOfApplicationId": null
    }
  ]
}
```