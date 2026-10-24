# Research: SERNANP Metadata Probe

**Status**: Draft (in progress)  
**Date**: Pending completion

## Executive Summary

This document records findings from Phase 0 research activities for the SERNANP Metadata Probe feature. The research phase must complete before proceeding to design artifacts in Phase 1.

---

## Research Goals

Resolve **NEEDS CLARIFICATION** items from Technical Context by:
1. Verifying Node.js environment compatibility
2. Confirming endpoint accessibility and response formats
3. Documenting any runtime constraints or limitations discovered

---

## Research Activities Completed

### Environment Verification

| Item | Status | Details |
|------|--------|---------|
| Node.js version | To be verified | Check `node --version` |
| ES modules support | Expected | Native since Node 14.8+ |
| Required packages | None for core logic | Using Node.js native capabilities only |

### Endpoint Probes (To be executed)

**Note**: Live probes are explicit research operations. Test files must remain deterministic and use synthetic fixtures.

| URL | Layer ID | Expected Content |
|-----|----------|------------------|
| `https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/1?f=pjson` | 1 | SERNANP layer metadata |
| `https://geoservicios.sernanp.gob.pe/arcgis/rest/services/sernanp_visor/servicio_descarga/MapServer/8?f=pjson` | 8 | SERNANP layer metadata |

---

## Pending Findings

- **Endpoint accessibility**: Requires live HTTP request
- **Response structure**: Requires observing actual pJSON format
- **Authentication requirements**: Must be documented if present
- **Timeout behavior**: Requires testing with configured duration

---

## Next Steps (Phase 1)

Upon completion of Phase 0 research, proceed to generate:
1. `data-model.md` - Core data structures and relationships
2. Contract files in `/contracts/` - Interface definitions
3. `quickstart.md` - Minimal reproducible example
