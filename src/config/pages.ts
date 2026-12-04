/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "familienlauf-anmelden": {
    "slug": "familienlauf-anmelden",
    "shape": "entry",
    "frame": {
      "link": null
    },
    "sources": [],
    "creates": [
      {
        "role": "main",
        "entity": "anmeldung_elternteil",
        "fields": [
          {
            "key": "eltern_vorname",
            "required": true
          },
          {
            "key": "eltern_nachname",
            "required": true
          },
          {
            "key": "eltern_email",
            "required": true
          },
          {
            "key": "eltern_handy",
            "required": true
          },
          {
            "key": "einwilligung_datenschutz",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": null,
        "shownRef": null
      },
      {
        "role": "children",
        "entity": "angemeldete_kinder",
        "fields": [
          {
            "key": "kind_vorname",
            "required": true
          },
          {
            "key": "kind_nachname",
            "required": true
          },
          {
            "key": "geburtsdatum",
            "required": true
          },
          {
            "key": "strecke",
            "required": true
          },
          {
            "key": "startpass_foto",
            "required": false
          },
          {
            "key": "email_speichern_erlaubt",
            "required": false
          },
          {
            "key": "kind_email",
            "required": false,
            "when": {
              "field": "email_speichern_erlaubt",
              "values": [
                "true"
              ],
              "op": "in"
            }
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "ref": "anmeldung"
      }
    ],
    "selections": [],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {},
    "choices": [
      {
        "id": "cap:children",
        "on": {
          "part": "children",
          "field": null
        },
        "source": {
          "kind": "keys",
          "fields": []
        },
        "taken": null,
        "max": {
          "each": null,
          "stock": null,
          "perSend": 5
        }
      }
    ]
  }
};
