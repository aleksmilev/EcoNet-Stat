# EcoNet Stat — AI Usage Log

**Date:** 28 November 2026  
**AI tool:** ChatGPT (including Deep Research)  
**Scope:** Project design, research, architecture and development planning before implementation.

This document records the project-related user prompts and summarizes the corresponding AI responses. Original spelling and wording are retained where recoverable. Attachment names are noted separately. Summaries are not full transcripts; the log covers the available conversation history, including the related initial design discussion. It does not certify that generated code, data sources or mathematical models have been independently verified.

## A. Initial design discussion (related conversation)

### 1. Hackathon assignment and template review

**Prompt:**
> taka tva e template-a a nie sem sushnost 7-ma tema i nqkak si ne dokazvame che kato se namalqt v edin sektor ne otivat pri drug a nqkak si obratnoto

**Attachments:** `econexus.html`, `ХАКАТОН 2026 - задание.docx`.

**AI response summary:** The discussion addressed whether the template demonstrates the intended reduction in resource consumption without transferring burdens to other sectors. The exact response is not available in the recovered history.

### 2. Clarification of the informational approach

**Prompt:**
> brat tva nqma da ima optimizaciq shtoto tva nqma da go ima sht e po skoro informativen sait koito shte scrape-va informaciq ot neta shte q proverqva i vkarva v saita ideqta e che nqkak si dokazvame obratnoto na tova koeto iskat nqkak si trqq pokajem kato namalim energiqta shte namalim i razhodite i emisiite ses se nqkak si ne go shvashtam pomosht

**AI response summary:** The project direction was clarified as a data-driven informational website rather than an optimization system. The exact response is not available in the recovered history.

### 3. Corrected HTML template

**Prompt:**
> dobre dai mi nov html shablon deto e pravilen

**AI response summary:** Generated a revised HTML prototype with eight sectors, sustainable practice examples, before/after metrics, intersectoral effects, filters and source/methodology information. Distinguished increases, no detected transfer and insufficient evidence. Real data collection and backend integration remained outstanding.

## B. Main EcoNet Stat development discussion

### 4. Initial demo analysis

**Prompt:**
> Let's start with this project. We have this idea for a website where we show the correlations between different economic sectors in Bulgaria. For now, we have developed a demo version of this idea. Can you analyse the attached document and tell me what you think.

**Attachment:** `econexus(1).html`.

**AI response summary:** Reviewed the interactive demo and its sector catalog, topology, controls and impact displays. Identified the need to distinguish illustrative calculations from real statistics and evidence-backed relationships.

### 5. Data collection and database requirements

**Prompt:**
> For data collection, we will use a system of web scrapers to specifically target OSI websites for the selected economic sectors. My idea is for the database to have two types of data: - exact numerical values over time - dynamic relations between different economic sectors. We need to have a clear schematic of the data that we need to collect, can you brainstorm on a plan for this - what valuse do we need to use

**AI response summary:** Proposed a sector/indicator data dictionary, historical observations and separately versioned relationships, with provenance, units, periods, economic classifications and validation. Identified potential official sources such as Eurostat, NSI, FIGARO, EEA and energy-market platforms. Distinguished statistical associations, structural flows and causal models.

### 6. Updated design and source investigation

**Prompt:**
> We updated the design. Analise it and perform the same investiagetion for the data structure needed and resorses used for the updated versiotn

**Attachment:** `econet_stat.html`.

**AI response summary:** Reviewed the revised UI and mapped its sectors, graphs and indicators to data requirements and candidate public datasets. Flagged synthetic baselines, monthly/hourly profiles, unsupported coefficients, overlapping sector classifications and limitations of available statistical granularity. Recommended explicit evidence and missing-data handling.

### 7. Final design review

**Prompt:**
> Last final update on the design (no big changes). Analise it

**Attachment:** `econet_stat(1).html`.

**AI response summary:** Compared the final prototype with its predecessor, identifying navigation and catalog changes, removal of optimization functionality and unchanged simulation logic. Recommended freezing the visual design and focusing on real backend data, methodology, source links and uncertainty. JavaScript syntax was checked; browser behavior was not comprehensively tested.

### 8. Infrastructure and AI pipeline design

**Prompt:**
> Now we think of the infrastructure. I would like to have two web servers: - One ReactJS frontend - One NextJS backend api that will call the database. We also need one database. Since we have a lot of dynamic, unstructured data, I want a NoSQL database. Recommend a good one for this specific situation. Last is the most difficult part: the web scraping and analysis service. The workflow there will be: We need to subscribe to websites and pages from which we extract this information. After that, for a set period of time, we need to perform a web scraping task. We need to find a web scraping tool that will be good for our project (I don't like to develop a web scraper myself, so we can use an already developed one). The web scraper job will return us some values, like energy expenses. We will give this extracted data to some, along with the old data and the response will contain two types of data that will be directly inserted into the database: - hard values for the specific sector - Relations between the selected economic sector to the rest of the sectors, this will be represented as a mathematical formula (the idea is to use this formula and the current states of the sectors to generate the "Топология на междусекторните потоци и зависимости" graphic). As an AI model, we will be using Google's Gemini API. On a more functional level, we can split this into two API requests: - First, we make a call to just extract the current values (for the first data type) - Second, the heavier request to calculate the relations between the selected sector and the rest of the sectors. For better quality of the response, we will need to provide more context (brainstorm on the details here). Can you explain my idea back to me to check if you understand it, but in more details.

**AI response summary:** Recommended React/Vite, a separate Next.js API, MongoDB and a Python intelligence worker. Proposed Firecrawl with official APIs preferred for structured data; scheduled source collection, deduplication, validation and historical revisions; two Gemini workflows for extraction and relationship proposals; deterministic statistical fitting, safe formula evaluation, model approval and an API-driven D3 topology. Discussed security, deployment and provisional resource requirements.

### 9. Deep Research architecture audit

**Prompt:**
> Now i need you to check every step of this plan and think of any week sport and how shoulde we make them better. [$deep-research](app://connector_openai_deep_research)  one every step and how we can improve it if neede

**AI response summary:** Submitted a Deep Research request for a comprehensive audit of the architecture, Bulgarian data coverage, collection pipeline, database, AI reliability, statistical validity, formula execution, security, costs, tests and implementation priorities. A completed research report was not available in the subsequent planning conversation.

### 10. Master development specification for Cursor AI

**Prompt:**
> I will start the development process, and I will be using CursorAI. My workflow will be to divide this into multiple sequential functionality implementations using the "plan .md files" option in Cursor. Every plan will be saved in /plans of my repo. I need you to make me one .md file that explains this project IN DETAILS as well as dividing the implementations into different functionalities.

**AI response summary:** Drafted the master project specification and an 18-phase implementation roadmap, covering infrastructure, registries, database, normalization, structured ingestion, scheduling, backend, frontend, web scraping, Gemini extraction, structural relationships, topology, statistics, Gemini relationship proposals, mathematical models, scenario API, scenario UI and deployment. Included acceptance criteria, a plan template and Cursor development rules.

### 11. Existing HTML prototype as frontend reference

**Prompt:**
> just one small note, i add this into the repo in the root of the project. In the plan for the steps of the frontend point to it

**Attachment:** `demo-v1.html`.

**AI response summary:** Proposed preserving the prototype as the authoritative visual and UX reference in frontend phases 08, 12 and 17, while replacing its hardcoded data, unsupported formulas and optimization logic. Initially referred to the wrong filename (`econet_stat.html`).

### 12. Filename correction

**Prompt:**
> it will be named demo-v1.html

**AI response summary:** Acknowledged that the root-level prototype reference must be `/demo-v1.html` throughout the plan. A separate Deep Research request was also initiated for this correction; no repository modification was confirmed by that action.

### 13. Updated master plan file

**Prompt:**
> Now give me the updated 00-master-project-plan.md file to add it in the repo and start development

**AI response summary:** Delivered `00-master-project-plan.md` (version 1.1) with the 18 implementation phases, corrected `/demo-v1.html` references and instructions for starting Phase 01 in Cursor Plan mode. The specification is planning material, not evidence that the services or economic models have been implemented or verified.

### 14. AI usage documentation

**Prompt:**
> In this project, we need to add everything made by AI. I need you to give me a short .md file consisting of every prompt that I gave you and a general summary of your response

**AI response summary:** Created this chronological Markdown disclosure log, preserving recoverable original prompts and summarizing the corresponding responses. Earlier unavailable response text is explicitly identified.

## C. AI-generated contributions and limitations

- HTML prototype and design feedback; data architecture, source research and infrastructure recommendations.
- Gemini extraction and relationship-analysis pipeline design; statistical, mathematical, security and validation requirements.
- `plans/00-master-project-plan.md` and proposed Cursor prompts, phase plans and acceptance criteria.
- `AI-USAGE.md` (this document).

This log does not cover future Cursor AI sessions, other team members' AI usage, or the full text of any separate Deep Research report. Append subsequent prompts, response summaries and generated/modified files as development proceeds. All suggested datasets, economic claims and models require verification before production use.