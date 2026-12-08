# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- A port the mock can't listen on ends the start with exit code 1 and a message (`Could not start: port 3433 on 0.0.0.0 is already in use (EADDRINUSE)`; likewise no permission for the port, or a `BIND_ADDRESS` not on the machine). Before, the mock printed `Server started` and exited with code 0, so a script or CI job could take another process on that port for the mock: Express 5 hands the error to the `listen` callback, which ignored it

### Documentation
- Start with the npm package: README, integration guide (consumers, CI example with a pinned version) and troubleshooting show `npx @baramundi/bconnect-mock` next to `npm start` from a clone; the README shows the real startup output
- Fixed variable names: CONTRIBUTING used `BCONNECT_MOCK_PROFILE`, which the server ignores (it started `standard-readonly`), now `BCONNECT_PROFILE`; troubleshooting used `BCONNECT_MOCK_PORT`, now `PORT`

## [0.13.0] - 2026-12-08

Checked against a live 26R2 bMS (26.2.147.11, 2026-12-08). Two changes clients see: PATCH now needs `Content-Type: application/json-patch+json` and answers anything else with 415, as the bMS does (`BCONNECT_PATCH_CONTENT_TYPE=lenient` restores the old behaviour); and each folder tree has one built-in root folder, which a PATCH can't edit (400), with the former top folders below it. 26R2 reports the build `26.2.147.11`. From this version on the mock is also on npm, as `@baramundi/bconnect-mock`.

### Added
- npm package `@baramundi/bconnect-mock` with npm provenance: `npx @baramundi/bconnect-mock` starts the mock. `.github/workflows/publish.yml` publishes it on a version tag, as bConnect-MCP and the n8n connector do. Publishing waits for the repository variable `NPM_PUBLISH_ENABLED` and an approval in the `npm` environment. The package ships `build/` and `fixtures/` (600 KB packed, 8 MB unpacked); `@types/swagger-ui-express` moved to the dev dependencies (#150)

### Changed
- PATCH accepts only `Content-Type: application/json-patch+json`, as every PATCH route in the 25R2, 26R1 and 26R2 specs declares and a live bMS enforces: `application/json`, another type or none now gets 415 `application/problem+json` (after the login check, before the ID lookup). Clients that sent `application/json` passed against the mock but failed on a real bMS. `BCONNECT_PATCH_CONTENT_TYPE=lenient` restores the old behaviour (#143)
- 26R2: `GET …/servermanagement/v2.0/ManagementServer` reports `26.2.147.11` instead of `26.2.137.0`, the build a live 26R2 bMS reported on 2026-12-08. Windows client agents of 26R2 endpoints report the same build; Mac and mobile agents stay `26.2` (#147)
- Folder trees as on a live bMS (26.2.147.11): job, operating system, software bundle, asset stock and asset type folders each have exactly one top folder, a built-in root folder below the hidden module root (`[Job Management]`, `[operating systems]`, `Software bundles`, `[Asset Stock]`, `[AssetTypes]`; the job folders' former top folder `Root` keeps its ID), with every other folder below it. A folder created without a parent goes below the root folder. PATCH on a root folder answers 400 `Root <kind> folder can not be edited.`, and any PATCH on the top logical group 500, as the live bMS does (#146)
- Docker base image `node:22.23.4-alpine` → `node:22.23.5-alpine` (#135)
- Runtime dependency tslib 2.8.1 → 2.9.1 (#131)
- Bumped dev dependencies: vitest 5.0.5 → 5.1.0 (#132), @vitest/coverage-v8 5.0.5 → 5.1.0 (#130), @typescript-eslint/eslint-plugin 8.72.1 → 8.72.2 (#133), prettier 3.9.10 → 3.10.1 (#134)
- Bumped CI actions: docker/login-action 4.7.0 → 4.8.0 (#129)
- Bumped dev dependencies (2026-12): @typescript-eslint/eslint-plugin 8.72.2 → 8.73.0 (#137), @vitest/coverage-v8 5.1.0 → 5.1.2 with vitest 5.1.0 → 5.1.2 (#139), supertest 7.3.1 → 7.3.2 (#140), @typescript-eslint/parser 8.72.2 → 8.74.0 (#141)

### Security
- Transitive dev dependencies updated for new advisories (`npm audit fix`): cross-spawn → 7.1.2 (critical), minimatch → 11.0.11 (moderate); this also moved eslint 10.14.0 → 10.16.0 in the lockfile, which superseded Dependabot's eslint 10.15.0 PR (#142)

## [0.12.0] - 2026-11-05

Checked against a live pre-release 26R2 bMS (26.2.110.0, read-only probe of 56 routes, with far more data than the earlier 26R1 probe). The 26R2 mode's routes, fields and statuses matched; 26R2 now reports the release build `26.2.137.0`. The other corrections apply to every release and change some values clients see: operating systems are named by platform (`Windows 11`, `iOS`), network endpoints answer `deviceInfo` null.

### Changed
- Fields a live bMS fills that the mock left out (formats from a probe of a live pre-release 26R2, 26.2.110.0, which had far more data than the 26R1 one; values synthetic). Spec conformance baseline 308/218/183 → 261/171/136 for 25R2/26R1/26R2:
  - AD users, groups and objects: a domain `sid` and the AD import `comment`; users get their `ldapPath` (from their org unit), large-scale groups an org unit
  - `GET …/Gateway` answers `availability`, `configurationStatus` and `lastContact`, `GET …/VpnAppliance` its `status`; before, the gateway answered only `lastContact` (null) and the appliance only its name
  - Security groups have an assigned security profile (one, as on the live bMS)
  - Variable definitions have a `category` and some a `defaultValue`; instances take their definition's category
- Spec conformance also checks the single objects (gateway, VPN appliance, management server) for spec fields without a value
- Values in the formats a live bMS answers (probes of a live 26R1 and a live pre-release 26R2), in every release:
  - Operating systems by platform: Android, iOS, Mac and Linux endpoints answer `operatingSystem` Android, iOS, macOS or Linux; the version is in `osVersionString` (`14.0`, `17.4`, `macOS 14.3`), a Linux distribution in `osVersionText`. Windows endpoints answer their version (`Windows 11`, `Windows Server 2022`), `Unknown` without an inventory; search still finds the edition (`Enterprise`). The operatingsystems module names them the same way, with `releaseId` 2009 as Windows reports it
  - Client agent versions of the release: Windows agents the release's build (`26.2.137.0` in 26R2) or, for about one in five, the one before; Mac and mobile agents major.minor (`26.2`); Linux endpoints none
  - Times: job instances and their steps, and download jobs, without a fraction of a second; update management's `lastInventory` with ticks, `lastSuccessfulUpdate` without a fraction; download job repetitions at `HH:mm`
  - AD objects' `ldapPath` is the distinguished name itself, without an `LDAP://` prefix
  - The management server is named by its host name (`bms01.corp.test`)
- Fields the 26R1 probe found empty, which the live 26R2 fills (spec conformance now checks them; a few more sampling cases in the baseline, 257/167/132 → 280/190/155):
  - Network devices answering SNMP (about three in four): `snmpName`, `upTime`, `vendorId` (IANA enterprise number), `snmpProperties` (the MIB-II system group) and a `description`; few with an assigned scanner, a `firstSeen` or a `manufacturer`. `deviceInfo` (26R2) is null, as on all network devices of the live 26R2
  - `registeredUserId` of Windows, Mac, iOS and Android endpoints: the AD user they are linked to (`adUserId`); large-scale endpoints link to generated AD users (most mobile devices and Macs, about one in nine Windows endpoints)
  - Android endpoints' `hostName`; some Linux endpoints' `comment`; few inventoried Windows endpoints in an IP network (`ipNetworkId`, `ipNetworkName`, `logicalMAC`)
  - Org units with the AD synchronization's `comment`, few logical groups with a `defaultDomain`, installed software with its usage dates (`autFirstUse`, `autLastUse`, `autLastData`)

### Fixed
- MAC addresses of generated endpoints are hex: large-scale Windows, Mac, Linux and network endpoints had decimal bytes, some with three digits (`00:1B:63:01:44:255`)
- 26R2: `GET …/servermanagement/v2.0/ManagementServer` reports the build of the 26R2 release, `26.2.137.0`, instead of the placeholder `26.2.0.0`. A read-only probe of a live pre-release 26R2 bMS (26.2.110.0, 56 routes) confirmed the 26R2 mode's routes, fields and statuses: the fields 26R2 removed from network endpoints and added to update management, `CloudConnectors` answering 404, and the API key and threshold routes

## [0.11.0] - 2026-11-03

26R2 mode follows the 26R2 OpenAPI specs and is not yet checked against a live 26R2 bMS; its management server reports the placeholder build `26.2.0.0`. Corrections from a live 26R2 probe will follow in a patch release.

### Added
- bMS 26R2 (`BCONNECT_BMS_VERSION=26r2`): everything since 26R1, answered with the fields of the 26R2 spec. Network endpoints lose the inventory fields 26R2 removed (`macList`, `operatingSystem`, `totalRAM`, `cpu`, `networkInfo`, `industrialDeviceInfo`, ...), `GET …/servermanagement/v2.0/CloudConnectors` answers 404 as the route is gone, and `GET …/ManagementServer` reports `26.2.0.0` (not yet confirmed on a live 26R2)
- 26R2 data, values synthetic and fixed per item, formats from the spec (no live 26R2 probed yet):
  - AD users, groups and objects have the 26R2 `type` values `ADUser` and `ADGroup` (26R1 and 25R2 keep `User` and `Group`); the projection renames enum values per release (`RELEASE_VALUES` in `src/middleware/specFields.ts`)
  - Network endpoints carry `deviceInfo` (manufacturer, module type, firmware version, serial number) from the mock's model, firmware and serial number
  - Unmanaged endpoints: `computerGroupName` (`corp.test` or `WORKGROUP`), `isPartOfDomain`, a Kerberos identity on most domain members (`isKerberosAuthenticated`, `kerberosPrincipal`, `endpointSid`, `adDnsName`; empty strings without one), `tokenExpirationDate` and `publicKeySha1Fingerprint`. 26R1 gets the same group as `networkGroupName`
  - Update management Windows endpoints: the cumulative update an endpoint is patched to (`osUpdateVersion` such as `KB5071541`, `osUpdateReleaseDate`) and `requiredOSUpdateInstalled` (`Yes` for patched endpoints, `No` otherwise, `Unknown` without an inventory)
- The routes 26R2 added (formats from the spec):
  - Thresholds of universal dynamic groups: `GET`/`POST …/universaldynamicgroups/v2.0/Thresholds`, `GET`/`PATCH`/`DELETE …/Thresholds/{id}`, `GET …/UniversalDynamicGroups/{id}/Thresholds`. Five thresholds derived from the profile's first groups and security profiles; one per group and security profile (409 otherwise), PATCH changes only the modifiable values
  - API key management: `POST …/servermanagement/v2.0/ApiKeys` answers the new key with its `apiKeySecret`, once (it is not stored); `GET`/`PATCH`/`DELETE …/ApiKeys/{id}`; names are unique (409)
  - Intune remote actions: `POST …/WindowsEndpoints/{id}/IntuneRemoteAction{Sync,Reboot,Retire,WindowsAutopilotReset,FreshRestart,Wipe}` answer `true` for an endpoint co-managed with Intune, 409 for others
  - Some inventoried Windows endpoints are co-managed with Intune (`coManagement` Intune, `modernManagementState` ManagedAndBaramundiAgentInstalled, an `entraIdDeviceId`), in every release; the probed live bMS had none
- Spec conformance covers 26R2, and its validator follows a `discriminator` to the subtype a value names

### Changed
- Endpoints closer to a live bMS (formats from the 26R1 probe; spec conformance baseline 450/363/328 → 350/262/227 for 25R2/26R1/26R2):
  - Large-scale endpoints of every type link to a logical group the profile has, named for their type (`Windows Endpoints`, `Linux Endpoints 3`, ...); Android, iOS, Mac, Linux and network endpoints had none, and Windows endpoints pointed to group IDs that did not exist
  - Inventoried Windows endpoints have an `ieVersionString`
  - A few logical groups name the DIP they install from (`dip`, a UNC path)
  - Fields the live bMS leaves null too are no longer reported as gaps: Android and Mac hardware/OS details, the SNMP/OPC UA details of network endpoints, `LogicalGroups.defaultDomain`
- BitLocker and Microsoft Defender states answer the spec's fields, following the inventory of their Windows endpoint (baseline → 332/244/209):
  - BitLocker: `isSecureBootEnabled`, `networkUnlockStatus`, `tpmData`, the startup PIN/USB key flags and the endpoint's disks, with `bitLockerVolumeData` on the Windows volume; endpoints without inventory have no disks and no TPM
  - Defender: `isMicrosoftDefenderActive` and, for inventoried endpoints, `microsoftDefenderState` (engine, definitions, protection flags, scans), with active/resolved threats and the highest severity from the profile's threats
  - The mock's own fields of these states (`conversionStatus`, `defenderStatus`, `signatureVersion`, ...) go into the spec's fields where they fit; strict routing no longer answers them
  - `OrgUnits.comment` is null on the live bMS too and no longer reported as a gap
- More record fields from the live 26R1 probe (baseline → 308/218/183):
  - Large-scale assets are owned by a Windows endpoint (`ownerId`, `ownerName`, `ownerType` Machine), large-scale job definitions are in a job folder (`folderId`, `folder`)
  - Job definitions: a `category` and a `description` on few (1 of 66 live)
  - DIPs: empty `details` and a `lastUpdate`; security profiles: `displayAdministratorIdentities`, `displayEndpointUserIdentities`
  - Variable definitions (not probed): `scopes`, those of their instances
  - Assets' `contact` is null on the live bMS too and no longer reported as a gap
- JSON Patch paths are case-insensitive, as on a live bMS (ASP.NET Core JsonPatch): each segment maps onto the patched resource's real property name, so the spec examples' `/Value`, `/IsActive`, `/IsAvailableViaGateway`, `/SecurityProfiles` work. Before, Thresholds and ApiKeys PATCH rejected them with 400, and 15 other PATCH routes (endpoints, logical groups, folders, security profiles, variables, ...) answered 200 but silently dropped the change. Fields a route doesn't let you modify are still rejected, by their camelCase name
- The route generator merges the fields of a discriminator's subtypes (26R2 `DownloadJob.interval`, `JobDefinition.validity.validityPeriods`); before, projection would have dropped a weekly interval's `weekdays`
- `POST WindowsEndpoints/{id}/TriggerInstallationViaIntune` answers 200 `true` as every version's spec says (was 204 without a body), and 409 for an endpoint not managed by Intune

## [0.10.0] - 2026-11-02

### Added
- Endpoints carry the inventory a live bMS answers, in the formats a read-only probe of a live 26R1 bMS showed (`src/profiles/endpointInventory.ts`, values synthetic and fixed per endpoint, for fixtures, generators and the read-write store):
  - Windows: about a third inventoried (`cpu`, `totalRAM`, `storageMedia` with EFI/Windows/recovery volumes, `primaryIP`/`ipList`, `osVersionString` such as `10.0.22631.4317`, `osVersionText`, `lastBoot`, `lastUser`, `timeZone` such as `UTC+01:00 Europe/Berlin`, `bootMode`, `energyScheme`, `uuid`); every endpoint has `clientAgentLink`, `clientAgentState`, `coManagement`, `modernManagementState`, `lastChange`, an empty `entraIdDeviceId` and `storageMedia` (empty when not inventoried). Date-times without fractions of a second, as on the live bMS
  - Linux: `managementMode` SSH, `sshConfiguration` (version, port 22, authentication method, user, host key), `hostName`, `osVersionText`, `primaryIP`, `timeZone`
  - Mac, iOS, Android: enrollment and ownership fields (`managementState`, `enrollmentType`, `owner`, `appleDEP`, `androidEnterpriseProfileType`, ...); enrolled devices also their network and OS details
  - Network endpoints: `operatingSystem` "Unknown", `snmpPort` 0, `totalRAM` 0, `sshAuthenticationMethod`, `sshConfiguration`, `hostName`, `macList`
  - `activity` is a sentence, as on the live bMS (was `Active`/`Idle`/`Updating`); the large-scale Windows endpoints no longer carry a three-part `osVersionString` unrelated to their OS
  - Values the live bMS could not show (no enrolled mobile devices there) follow the spec; enum values chosen by their length in the probe are marked in the code
- Assets, asset types, job definitions, job instances and installed Windows software carry the fields a live bMS fills, in the probe's formats (`src/profiles/recordFields.ts`):
  - Assets: `assetTypeId` (the asset type of that name), three `additionalProperties` from location, department and warranty, empty `assetReferenceList`, `energyOn`/`energyOff` -1, zero costs, `url` "http://" (the live default), `lastChanged`, `comments` on some
  - Asset types: parent folder (`guidParent`, `parentName`), `energyOptions` "0", `iconChanged`, `purchaseDate`, zero costs, `url`
  - Job instances: `delays` 0 and `steps` (type, description, state, last action) that match the instance's state
  - Installed Windows software: half managed (`source`/`category` ManagedSoftware, `applicationId`), half `Inventoried`; `detectionRuleId`, `lastFound`, `autUsage` AutDeactivated
  - Job definitions: a `comment` on about a third
- The spec conformance test no longer reports fields a live bMS leaves null on every item too (endpoints: `assignedScannerId`, `registeredUserId`, Windows `customState`, `logicalMAC`, ...; asset types: `contact`, `costCenter`, `encodedIcon`, `summary`, ...; job instances `nextExecution`, job definitions `validity`, software `autFirstUse`/`autLastUse`/`autLastData`). Baseline 2234 -> 815 lines
- Synthetic values decide each choice (inventoried, managed, has a comment, ...) independently and in the live bMS's proportions (`roll()` in `src/profiles/seeded.ts`)

## [0.9.1] - 2026-11-02

### Fixed
- 26R1 `GET /compliance/v2.0/DetectedRuleViolations` and `/Endpoints/{endpointId}/DetectedRuleViolations` answer the spec's required `state` in strict routing: `Active`, or `Ignored` for the violations the mock flags as ignored. The spec leaves the values open; `Active` is what bMCWeb's client expects, not yet checked against a live bMS. The conformance baseline has no spec violations left
- 25R2 answers the sub-resources of universal dynamic groups (`UniversalDynamicGroups/{id}/…Endpoints`, `JobInstances`, `InstalledWindowsSoftware`): the groups were loaded for 26R1 only, so every group ID answered 404, though the 25R2 fixtures link endpoints, job instances and software to them
- `GET /servermanagement/v2.0/Objects/{id}/Rights` answers the spec's `ObjectPermissions` (`objectId`, `objectName`, `inheritRights`, `securityProfilePermissions` per security profile) for a known object (endpoint, group, job, folder), and 404 for an unknown one. Before, it answered a made-up `rights` list for any ID, which strict routing cut down to `objectId`
- Large-scale profiles answer the local administrative account of a generated Windows endpoint (was 404)
- The spec conformance test checks all GET routes: it takes the IDs for 14 more routes from another module's list or the fixtures (UDGs in 25R2, Windows applications and job definitions, Entra devices, objects, local admin accounts, UDG folders). The baseline holds only `never set` fields now

## [0.9.0] - 2026-11-02

### Fixed
- Strict routing no longer drops spec fields the mock's data keeps under other names (#86). Before the projection, `src/middleware/specFields.ts` derives them per spec schema; a value stored under the spec's name wins, and the data itself is unchanged:
  - SecurityGroups: `groupName` (from `name`), `assignedSecurityProfiles` (`{ id, name }` from the write model's `profiles`)
  - InstalledWindowsSoftware: `name`, `vendor`, `installed`, `endpointName`
  - AD users, groups and objects: `name`, `firstName`/`lastName`, `mail`, `principalName`, `ldapPath`, `domain`, `objectGuid`, `type`, `orgUnit` (the org unit's name)
  - Endpoints (all types): `modelName`, `clientAgentVersion`, `registeredUser`, `macList`, `logicalGroup` (the group's name), `supervised`, `uniqueDeviceId`
  - Assets: `name`, `inventoryNumber`, owner (`ownerId`, `ownerName`, `ownerType`); asset types: `comments`
  - Microsoft Defender threats: `detectionTime`, `endpointId`, `endpointName`, `threatStatus`, `isActive`; Defender endpoints: `isMicrosoftDefenderActive`
  - Job definitions: `displayName`, `folder`; variable instances: `name`, `type`, `category`, `scope`, `ownerId`, `ownerName`, `isDefault`
  - Logical groups, security profiles, variable definitions: `comment` (from `description`); unmanaged endpoints: `osVersionText`, `networkHostname`, `macAddresses`
  **Clients see more fields filled than before**; fields the mock has no data for stay `null`
- The spec conformance test reports spec fields that no item of a list sets (`never set`), which catches this kind of difference; the response shapes carry their schema name (`n`) for it

### Changed
- Tagged releases are published as regular GitHub releases and marked Latest (were all pre-releases, so Latest stayed on v0.3.2)
- Runtime dependency express 5.2.1 → 5.3.0 (#101)
- Dependabot also watches the Docker base image (`node:22.23.4-alpine`); it proposes no major updates of the Node image and `@types/node`, which move with the Node version by hand

### Removed
- The unused runtime dependency `dotenv` (nothing imported it); `@types/node` now matches the Node 22 runtime (was 25)

## [0.8.1] - 2026-10-30

### Removed
- The `optionalDependencies` entry `@rolldown/binding-linux-arm64-gnu`, a workaround from the initial commit: npm installs the matching native binding through rolldown itself, also on arm64 Linux

### Security
- CVE-2026-111497 ("Node2Shell", Brotli out-of-bounds write in Node.js): the Docker image runs on `node:22.23.4-alpine` (was `node:20-alpine`; Node 20 is end-of-life and gets no fix), CI and release build on Node 22, `.nvmrc` and `engines.node` require 22.23.4
- Compressed request bodies (`Content-Encoding: br`, `gzip`, `deflate`) are no longer decompressed and answer 415 `problem+json`. The JSON parser runs before the API key check, so before this any unauthenticated request could reach the Brotli decoder
- Dependencies: `zod` 4.6.7 (GHSA-mrhx-c7xc-m3w5, high), `body-parser` 2.4.0 (GHSA-27r3-jxmh-p828, high), `qs` 6.17.1 (GHSA-6pq8-jhm2-2vcw)
- Dev dependencies: `vitest` and `@vitest/coverage-v8` 5.0.5 (GHSA-qxg6-89mg-rqv8, GHSA-xp26-3454-mjgp in `@vitest/mocker`); `npm audit` reports no vulnerabilities

## [0.8.0] - 2026-10-07

### Added
- Assets carry the spec's identifier `assetId`, asset types `guid` (both equal to `id`); `POST /v2.0/Assets` sets `assetId` too. Spec-conformant clients couldn't find an asset's ID before
- The spec conformance test also covers the `largescale-readonly` profile (generated data)
- `tests/conformance`: every GET answer of both specs is validated against the spec schemas (types, enums, formats, required and undefined fields). Known differences are kept in a baseline that can only shrink (`npm run spec-conformance:update`); it starts at 1811 lines, mostly fields the spec doesn't define

### Changed
- More 404 answers word for word as on a live bMS (26R1 probe version 6, 2026-10-07, all 118 GET routes with one ID):
  - a hidden tree root, by ID or for its children, gets a typed answer with the ID in upper case: `application/json`, `"title":"Not Found"`, `"detail":"job folder [ID] not found or not visible due to missing rights."` (likewise "OrgUnit" for org units and universal dynamic group folders, "operating system folder", "asset stock folder", "asset type folder", "software bundle folder"); logical groups answer `problem+json` "Object [ID] not found …"
  - `compliance/…/Endpoints/{id}/DetectedRuleViolations`, `compliance/…/WindowsEndpoints/{id}/DetectedVulnerabilities` and `endpoints/…/EntraIdData/{id}` answer a bare 404 (`"title":"Not Found"`, no message)
  - `servermanagement/…/Microservices/{id}`: `application/json`, `"detail":"Microservice with id [<id>] not found."`
  - `jobs/…/JobDefinitions/{id}/KioskReleases` answers an unknown job definition with 200 and an empty list
  - every other route keeps the generic `problem+json` "Object [<id>] not found or not visible due to missing rights.", which the probe confirmed for 111 of the 118 routes
- Rule violations exist only for iOS, Android and Mac endpoints, as on a live bMS: the fixtures and the large-scale generator point them to such endpoints, and `Endpoints/{id}/DetectedRuleViolations` answers a bare 404 for any other endpoint (before: Windows endpoints only)
- Trees look as on a live bMS (26R1 probe, 2026-10-07): the top items of logical groups, org units and folders no longer have `parentId: null`, but point to the hidden root node of their module, and every item names its parent in `parent`. Hidden roots: `[environment]` (`299d0b30-…`, logical groups, org units, universal dynamic group folders), `[Jobs Module]` (`8e5102e3-…`), `[Modul OS-Install]` (`5f77955e-…`), `[InventoryAssets]` (`dc3233ba-…`, both asset folder trees), `[Modul Deploy]` (`e09ee6e7-…`). As on the bMS, the hidden root answers 404, by ID and for its children. Created items without a parent get the hidden root too. **Clients that find top items by `parentId == null` find none, as against a real bMS.** Removes 72 lines from the spec conformance baseline
- In strict routing, every successful answer carries exactly the spec's fields, as a live bMS does (26R1 probe, 2026-10-07: the items of all 39 list routes with data have exactly the spec's fields). Fields the spec doesn't define are dropped (e.g. `LogicalGroup.displayName`, `Asset.id`, `Endpoint.endpointType`); nullable spec fields the mock has no data for come as `null`. The internal data is unchanged, so relations and search keep working; lenient routing answers unprojected. The route table now also holds each route's response shape (`RESPONSE_SHAPES`)
- `CloudConnectors`, `Dips`, `Microservices`, `PxeRelays` and (26R1) `ApiKeys` answer with a plain array, as in the spec: no paged envelope, no paging, no search (`Dips` was a single object)
- `PageSize` behaves as on a live bMS (26R1, checked 2026-10-07): **20** when it's missing, `0` or invalid, and at most **1000**; larger values are capped. None of these is an error any more (before: no `PageSize` returned the whole list, `0` too, and values above 10,000 or below 0 got 400). The parameter name is matched case-insensitively
- Error answers have the live bMS's shape (26R1, checked 2026-10-07) instead of the mock's `{"error": …}`; the mock's message moved to the `X-BConnect-Mock-Reason` header and the request log:
  - unknown ID: 404 `application/problem+json`, title "Object [<id>] not found or not visible due to missing rights."
  - 400s: `application/json` with `"title":"One or more validation errors occurred."` and `errors` per field
  - 401: problem details, no `WWW-Authenticate` header; 403, 405, 500 and others: problem details
- In strict routing, a path parameter that isn't a GUID gets 400 with the spec's parameter name (`"errors":{"id":["The value 'x' is not valid."]}`), as on a live bMS; before, most routes answered 404. The route table now also records each route's parameter names and request body schema (`ROUTE_DETAILS`)

### Fixed
- A list without data answered 404 ("… not available") instead of an empty page: on `minimal-*`, `AndroidEndpoints`, `SecurityGroups`, `SecurityProfiles`, `InstalledWindowsSoftware` and `VariableInstances`. A live bMS answers an empty list with 200 and `totalItems: 0`; so does the mock now
- `AssetStock/Folders/{id}/Folders` and `AssetTypes/Folders/{id}/Folders` answered 200 with an empty list for an unknown folder; they now answer 404, like the other folder routes
- `minimal-readwrite` and `largescale-readwrite` started with Windows endpoints only: every other list that reads the state (Android, Linux, Mac, iOS, network and industrial endpoints, logical groups, job definitions and instances, assets, variables) was empty, e.g. 0 logical groups instead of 300 on large-scale. Every read-write profile now starts with the data of its read-only twin; each store is built on first use, so large-scale stays lazy. `largescale-readwrite` also lacked the iOS, network, industrial endpoint and job instance generators, and `minimal-readwrite` the 26R1 data (`Bundles` …)
- More routes ignored writes in the read-write profiles: deleted items stayed in the lists of `Bundles`, `BundleApplications`, `Bundle/Folders`, `IosEndpoints`, `NetworkEndpoints`, `IndustrialEndpoints` and `StaticGroups`, and most of them could still be fetched by ID. Lists served from the profile's data (`resolveEntityData`) now read the state store once there is one. A test now deletes an item through every `DELETE` route and checks its list and get-by-ID
- `DELETE /v2.0/UnmanagedEndpoints/{id}` answered 403 in the read-write profiles too; it now deletes (204, then 404)
- On the `largescale-*` profiles, the Microsoft Defender states and threats (standard fixtures, no generator) linked to the standard Windows endpoints, which don't exist there, so `MicrosoftDefender/WindowsEndpoints/{endpointId}/Threats` answered 404 for every endpoint of the Defender state list. They now link to the first generated Windows endpoints (ID and name)
- BitLocker secrets of endpoints without a startup PIN had `initialStartupPin: null`; the spec's field is an optional, non-nullable string, so it is now left out
- In the read-write profiles, sub-resource lists (`LogicalGroups/{id}/KioskReleases`, `Endpoints/{id}/JobInstances` …) read only the startup fixtures: items created with POST were missing under their parent, deleted ones were still listed, and a created parent answered 404. Get-by-ID fell back to the fixtures too, so a deleted item could still be fetched. Both now read the entity's state store once one exists, like the main lists
- KioskReleases follow the spec's model: a job definition released to a target (`assignmentTargetId`/`Name`/`Type`, `jobDefinitionId`/`Name`/`DisplayName`/`Category`/`SupportedPlatforms`) instead of a versioned kiosk app (`name`, `version`, `status`). `POST /v2.0/KioskReleases` takes the spec body `{ assignmentTargetId, jobDefinitionId }`, derives the other fields from the job definition and the target (Windows, Android, iOS, Mac endpoint, logical group or AD object), and answers 404 for an unknown one; `SearchQuery` searches the job definition name (with several keywords: also the display name and the target name) (#68)
- Windows, Android, Linux and Mac endpoints in the standard fixtures had their type only in the mock-only `endpointType`, not in the spec's `type`, so `/endpoints/v2.0/Endpoints` items had no `type` once answers were projected onto the spec
- On the `largescale-*` profiles, items of a generated list couldn't be fetched by ID, sub-resources of generated parents answered 404, and lists without a generator (`OrgUnits`, `SecurityGroups`, `Gateway` …) were empty or 404: 131 spec routes in all. The large-scale profiles now serve the generated data to every handler (built per entity type on first use, then cached; ~0.5 s and ~100 MB for all of them) and the standard fixtures where no generator exists
- Values outside the spec's enums and formats, in fixtures and generators: job instance `state` (`Completed` → `FinishedSuccessfully`, `Failed` → `FinishedWithError`, `Pending` → `Queued`), job definition `type` (→ `WindowsJobDefinition`), AD user `type` (`ADUser` → `User`), Defender threat `severity`/`category`, bundle `type` (→ `Install`/`Uninstall`), download job `stateValue` and `interval` (now Daily/Weekly repetitions), cloud connector, PXE relay and DIP `state`, the updatemanagement projection's enums and `updateProfileId` (now a GUID), asset `purchaseDate` (date-time), API key `expirationDate` (date) and `securityProfiles` (GUIDs), and `Deprecated_IndustrialEndpoint` as the 26R1 type in aggregated endpoint lists. DIPs have the required `hostName`
- A request body that isn't valid JSON answered 500; it now gets 400 with `errors`, naming the body parameter (e.g. `logicalGroup`)
- 44 fixture IDs weren't valid GUIDs (e.g. BitLocker `bl000001-…`, API keys `ak011111-…`, download jobs `dj011111-…`), so they couldn't be fetched by ID in strict routing; their letters outside 0-9a-f were replaced (`b1000001-…`, `ac011111-…`, `d7011111-…`). A test now checks every fixture ID

## [0.7.0] - 2026-10-07

### Fixed
- `Page` was read as 1-based, so `Page=1` returned the first page again on every list route, and paging through a list never reached its second page. `Page` is zero-indexed, as the spec says ("the zero-indexed number of the first page") and the README documented: `Page=0` is the first page, `Page=1` the second (#69)

### Changed
- Lists answer with the spec's PagedList envelope, as a live bMS does: `currentPage`, `pageSize`, `totalPages`, `totalItems`, `hasPreviousPage`, `hasNextPage`, `data`. The mock-only `page` field is replaced by `currentPage`; `totalPages`, `hasPreviousPage` and `hasNextPage` are new (#69)

## [0.6.0] - 2026-10-07

### Changed
- Strict module routing now answers rejected requests exactly as a live bMS does (26R1, checked 2026-10-07), instead of 404 with a mock `{"error": …}` body:
  - no module: 404 `application/json` `{"Message":"No HTTP resource was found that matches the request URI '…'."}`
  - unknown module: **400** `text/plain` "The request URI is invalid. Route data could not be determined. …" (was 404)
  - route not in the module, or not in the spec: 404 `application/problem+json` with `type`, `title`, `status`, `traceId`
  - method not in the spec: 405 `application/problem+json`, with `Allow`

  The mock's explanation moved to the `X-BConnect-Mock-Reason` response header (exposed to browsers via CORS) and the request log (#66)

## [0.5.1] - 2026-10-07

### Fixed
- The operatingsystems module answered `Folders` and `WindowsEndpoints` with the jobs folders and the full 53-field endpoint. It now has its own data, as in the spec (#53):
  - `/operatingsystems/v2.0/WindowsEndpoints[/{id}]` returns the OS view: `endpointId`, `endpointName`, `bootEnvironmentId`, `hardwareProfileId`, `isOSInstallAllowed`, `inheritsAutoInstallation` and `operatingSystem` (name, version, displayVersion, releaseId, localeId, derived from the endpoint's OS name). `PATCH` (JSON Patch) changes the four OS settings in read-write profiles until `/api/reset`, and answers 400 for other fields
  - `/operatingsystems/v2.0/Folders…` lists, creates, updates and deletes OS folders, separately from the jobs folders; `Folders/{id}/Folders?includeSubfolders=true` returns all descendants (jobs folders too)
- The OS folder fixture IDs (`os000001-…`) weren't valid GUIDs; they are now `f4000001-…`, which the mock-only `/v2.0/OSFolders` route returns too

## [0.5.0] - 2026-10-07

### Added
- `BCONNECT_MANAGEMENT_SERVER_VERSION` overrides the version `GET /v2.0/ManagementServer` reports, to test how clients handle an unknown or malformed version (#61)

### Changed
- `GET /v2.0/ManagementServer` returns only the spec's fields: `name`, `version`, `state`, `plannedServerRestartTimes`. The mock-only fields `id`, `type`, `hostname`, `port`, `databaseVersion`, `isLicensed`, `licenseExpiresAt` and `installedAt` are gone (#61)

### Fixed
- `GET /v2.0/ManagementServer` reported `26.1.0.5678` for every bMS version, so clients couldn't detect 25R2 (bConnect-MCP#159). It now reports `25.2.0.0` for 25R2 and `26.1.161.0` for 26R1, the format a live 26R1 returns. The large-scale profiles answered 404; they now return a management server too (#61)
- Strict module routing let `DELETE /assets/v2.0/AssetTypes/Folders` through, treating `Folders` as the `{id}` of `AssetTypes/{id}`. A literal segment now wins over a path parameter, as in ASP.NET routing, so the guard answers 405 (`Allow: GET, POST`). It's the only such overlap in the 25R2 and 26R1 specs (#60)

## [0.4.1] - 2026-10-07

### Fixed
- The request log and `/metrics` missed every response sent before the logging middleware ran: module-routing 404/405 (#49), rate-limit 429 and auth 401. Both are now registered first, and the log shows the path as requested, with its module prefix (`/bconnect/compliance/v2.0/Rules`), instead of the stripped `/v2.0/Rules` (#58)

## [0.4.0] - 2026-10-06

### Changed
- **Breaking:** routes now answer only under the module prefix that owns them in the bConnect spec of the selected bMS version, as on a real bMS. A path without a module (`/v2.0/...`, `/bconnect/v2.0/...`), with an unknown module, or with a module that doesn't own the route gets 404; a route the spec doesn't declare gets 404, and an undeclared method on a declared path gets 405 with `Allow`. Set `BCONNECT_MODULE_ROUTING=lenient` to restore the previous behaviour. The route table is generated from the specs (`npm run generate-module-routes`) (#49)

### Fixed
- README and TROUBLESHOOTING named the profile variable `BCONNECT_MOCK_PROFILE` (default `minimal-readonly`), which the server ignores; it is `BCONNECT_PROFILE` (default `standard-readonly`) (#56)

### Upgrading from 0.3.x
- Use module-prefixed paths, e.g. `/bconnect/endpoints/v2.0/WindowsEndpoints` instead of `/v2.0/WindowsEndpoints`; each route's module is the spec file that declares it (`npm run generate-module-routes` lists them in `src/generated/moduleRoutes.ts`)
- Or set `BCONNECT_MODULE_ROUTING=lenient` to keep the 0.3.x behaviour

## [0.3.3] - 2026-10-06

### Security
- Resolved all 13 `npm audit` advisories, including critical `proxy-addr` IP spoofing (GHSA-jqcg-44mw-7w3h) and moderate `qs` / low `body-parser` DoS in runtime dependencies; dev-only fixes for `brace-expansion`, `postcss`, `js-yaml`, `nanoid`, `source-map-js`, `@redocly/openapi-core`, `@humanfs/node` and vitest (4.1.10 → 4.1.11) (#51)

### Fixed
- `POST /v2.0/LogicalGroups` now requires `name` as in the spec's `LogicalGroupForCreation` (25R2 + 26R1), instead of `displayName`; a body without `name` gets 400 naming `name`. Created groups also get `displayName` mirrored from `name`, so they read back like fixture groups. LogicalGroups search also matches the spec fields `name` and `comment` (#48)
- The OpenAPI document declares 403 (not 501) for writes on read-only profiles, matching the runtime (#33)

### Added
- `scripts/publish-image.sh` builds and publishes the multi-arch image locally, without GitHub Actions (#32)

### Changed
- The GHCR image `ghcr.io/baramundisoftware/bconnect-mock` is public; `docker pull` needs no login (#47)
- README and SECURITY.md state that this is not an official baramundi product, without baramundi support or SLA; security response times are best-effort (#52)
- Bumped dev dependencies: eslint 10.6.0 → 10.12.0 (#40), @typescript-eslint/parser 8.64.0 → 8.71.0 (#41), @typescript-eslint/eslint-plugin 8.62.1 → 8.64.0 (#21), vitest 4.1.1 → 4.1.10 (#22), prettier 3.8.1 → 3.9.5 (#24), tsx 4.23.0 → 4.23.1 (#37), @rolldown/binding-linux-arm64-gnu 1.0.3 → 1.1.5 (#23)
- Bumped CI actions: actions/setup-node 6 → 7 (#36), docker/setup-buildx-action → 4.4.1 (#30, #46), docker/build-push-action 7.3.0 → 7.4.0 (#45), docker/login-action → 4.6.0 (#30, #43), actions/download-artifact → 8 (#30)
- Corrected factual and command errors in the docs (#31, #33)

## [0.3.2] - 2026-07-10

### Security
- Resolved high/moderate `npm audit` advisories: form-data CRLF injection (GHSA-hmw2-7cc7-3qxx) and js-yaml quadratic-complexity DoS (#16)

### Changed
- Bumped runtime dependencies: zod 4.3.6 → 4.4.3 (#14), dotenv 17.3.1 → 17.4.2 (#11)
- Bumped dev dependencies: eslint 10.1.0 → 10.6.0 (#13), @typescript-eslint/eslint-plugin 8.57.2 → 8.62.1 (#12), tsx 4.21.0 → 4.23.0 (#10)
- Bumped CI actions: actions/checkout 4 → 7 (#15), actions/setup-node 4 → 6 (#9), docker/metadata-action 5 → 6 (#8), docker/build-push-action 5 → 7 (#7); clears the Node.js 20 deprecation warnings
- SBOM is now generated on demand; stopped committing `sbom.json` to the repository

### Fixed
- Removed forbidden non-null assertions in `WindowsUpdatesGenerator` and `updateManagement` route; lint is clean with 0 warnings (#17)
- Updated contact email to bernd.wiedemann@baramundi.de

## [0.3.1] - 2026-06-09

### Fixed
- Updated copyright from "baramundi software AG" to "baramundi software GmbH" across all files
- Removed premature `npm install -g` option from README (not yet published to npm)

### Added
- CI badge to README
- `.editorconfig` for contributor consistency

## [0.3.0] - 2026-06-09

Initial release. Mock server for the baramundi bConnect V2.0 REST API.

- 6 data profiles: minimal/standard/largescale x readonly/readwrite
- 264 endpoints (26R1 mode) / 228 endpoints (25R2 mode)
- Swagger UI at /api-docs
- Pagination, search, sort on all list endpoints
- Full CRUD on readwrite profiles with in-memory state
- Rate limiting, CORS, input validation, HTTP security headers
- Docker support
