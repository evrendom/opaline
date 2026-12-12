# December 2026 model pricing update

Checked against first-party documentation on December 12, 2026. Rates are USD per million tokens for standard first-party API processing. They are not subscription charges and have not been reconciled against an invoice.

| Model / request date | Context | Uncached input | Cache read | Cache write | Output |
| --- | --- | ---: | ---: | ---: | ---: |
| GPT-6.3 Astra, December 11 onward | up to 272,000 | 8 | 0.40 | 10 | 40 |
| GPT-6.3 Astra, December 11 onward | over 272,000 | 16 | 0.80 | 20 | 60 |
| GPT-6.2 Astra, November 17 onward | up to 272,000 | 8 | 0.40 | 10 | 40 |
| GPT-6.2 Astra, November 17 onward | over 272,000 | 16 | 0.80 | 20 | 60 |
| GPT-6.2 Sol, November 17 onward | up to 272,000 | 2 | 0.10 | 2.50 | 10 |
| GPT-6.2 Sol, November 17 onward | over 272,000 | 4 | 0.20 | 5 | 15 |

GPT-6.2 Astra and GPT-6.2 Sol launched on November 17, followed by GPT-6.3 Astra on December 11. All three use a 1,050,000-token context window and move the full request to the long-context band above 272,000 input tokens (2× input and cache rates, 1.5× output). Fast/Priority doubles every token class in both bands.

GPT-6.2 Astra and GPT-6.2 Sol use 3× Standard for Ultrafast through February 28, 2027 Pacific time. The 6× rate starts at midnight Pacific on March 1 (08:00 UTC). Requests on either side of that instant are priced separately, even on the same UTC reporting day. GPT-6.3 Astra does not support Ultrafast mode, so an Ultrafast request on it stays unpriced.

## Corrections and lifecycle boundaries

- **GPT-5.6 Sol**: OpenAI guaranteed promotional rates ($4/$20 base, $8/$30 long) at least through November 21. We verified standard rates ($5/$30 base, $10/$45 long) on December 12, not the exact transition date. Requests from November 22 through December 11 return no estimate in either band until dated evidence is available.
- **Claude Sonnet 5.5**: Anthropic prices cache reads at 0.05× input ($0.10/MTok, matching Opus 5.5's multiplier), not $0.20/MTok.
- **Claude Opus 4.8**: Fast mode was removed on November 30, 2026 (`effectiveTo: "2026-11-29"`).
- **Gemini 4 Carbon and Hydrogen**: aligned effective dates with Google's release dates (Carbon announced October 28 / GA November 10; Hydrogen GA November 12). Carbon and Argon still transition from their $2/$10 introductory rate to $4/$20 on December 1.

## Rebuilds

The rate card feeds the run index pricing fingerprint (`RUN_INDEX_PRICING_VERSION`). Merging this change rebuilds the stored run index generations, as every earlier pricing change did.

## Sources

- [GPT-6.3 Astra documentation](https://developers.openai.com/api/docs/models/gpt-6.3-astra): December 11 release, model ID, 1.05M context window, token rates, long-context rule, Fast support and no Ultrafast mode.
- [GPT-6.2 Astra documentation](https://developers.openai.com/api/docs/models/gpt-6.2-astra) and [GPT-6.2 Sol documentation](https://developers.openai.com/api/docs/models/gpt-6.2-sol): November 17 release, model IDs, context windows and token rates.
- [OpenAI pricing](https://developers.openai.com/api/docs/pricing): Standard, Fast and Ultrafast tables (including the February 28, 2027 Ultrafast promotional boundary and GPT-5.6 Sol's standard rate).
- [OpenAI API changelog](https://developers.openai.com/api/docs/changelog): November 17 GPT-6.2 launch and December 11 GPT-6.3 Astra launch.
- [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) and [Anthropic release notes](https://platform.claude.com/docs/en/release-notes/overview): Sonnet 5.5's 0.05× ($0.10/MTok) cache-read rate and November 30 removal of Opus 4.8 Fast mode.
- [Google Gemini API changelog](https://ai.google.dev/gemini-api/docs/changelog): Gemini 4 Carbon GA (November 10), Hydrogen GA (November 12), Neon GA (November 18), and December 1 Carbon/Argon standard pricing.
