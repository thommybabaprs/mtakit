/**
 * Curated lists of MTA:SA functions that exist on only one side.
 *
 * Only functions with no counterpart on the other side are listed: shared
 * functions with different signatures (showCursor, bindKey, outputChatBox,
 * playSoundFrontEnd, getPlayerSerial...) are left out on purpose, because a
 * false positive costs more trust than a missed bug.
 *
 * v0.2 will generate complete lists from the MTA wiki.
 */

export const SERVER_ONLY: ReadonlySet<string> = new Set([
  // Database
  "dbConnect", "dbExec", "dbQuery", "dbPoll", "dbFree", "dbPrepareString", "executeSQLQuery",
  // Accounts
  "getAccount", "getAccounts", "getAccountsBySerial", "getAccountsByIP", "getAccountsByData",
  "addAccount", "removeAccount", "copyAccountData", "getAccountData", "setAccountData",
  "getAllAccountData", "getAccountName", "getAccountPlayer", "getAccountSerial", "getAccountIP",
  "getPlayerAccount", "isGuestAccount", "logIn", "logOut", "setAccountPassword", "setAccountName",
  // Admin, bans and players
  "kickPlayer", "banPlayer", "addBan", "removeBan", "getBans", "reloadBans",
  "redirectPlayer", "spawnPlayer", "setPlayerName", "getPlayerIP", "getPlayerCount",
  "setPlayerMuted", "isPlayerMuted", "takePlayerScreenShot", "setPlayerScriptDebugLevel",
  "getPlayerACInfo", "resendPlayerModInfo", "resendPlayerACInfo", "setPlayerWantedLevel",
  "getPlayerAnnounceValue", "setPlayerAnnounceValue",
  // Weapons
  "giveWeapon", "takeWeapon", "takeAllWeapons",
  // ACL
  "isObjectInACLGroup", "hasObjectPermissionTo", "aclGet", "aclGetGroup", "aclCreate",
  "aclCreateGroup", "aclDestroy", "aclDestroyGroup", "aclGroupAddObject", "aclGroupRemoveObject",
  "aclGroupAddACL", "aclGroupRemoveACL", "aclGroupList", "aclGroupListObjects", "aclGroupListACL",
  "aclList", "aclListRights", "aclSave", "aclReload", "aclSetRight", "aclGetRight", "aclRemoveRight",
  // Resources and server
  "startResource", "stopResource", "restartResource", "refreshResources", "createResource",
  "copyResource", "renameResource", "deleteResource", "getResourceInfo", "setResourceInfo",
  "getResourceACLRequests", "updateResourceACLRequest", "outputServerLog", "setServerPassword",
  "getServerPassword", "shutdown", "setGameType", "setMapName", "setRuleValue", "getRuleValue",
  "removeRuleValue", "callRemote", "setMaxPlayers", "getServerConfigSetting",
  "setServerConfigSetting", "getServerHttpPort", "getServerPort", "setGlitchEnabled",
  "isGlitchEnabled",
  // Events and elements
  "triggerClientEvent", "triggerLatentClientEvent", "setElementVisibleTo", "clearElementVisibleTo",
  "isElementVisibleTo", "setElementSyncer", "getElementSyncer",
  // Teams and vehicles
  "createTeam", "setPlayerTeam", "setTeamName", "setTeamColor", "setTeamFriendlyFire",
  "spawnVehicle", "respawnVehicle", "toggleVehicleRespawn", "setVehicleRespawnDelay",
  "setVehicleIdleRespawnDelay", "setVehicleRespawnPosition",
]);

export const CLIENT_ONLY: ReadonlySet<string> = new Set([
  // Drawing
  "dxDrawText", "dxDrawRectangle", "dxDrawImage", "dxDrawImageSection", "dxDrawLine",
  "dxDrawLine3D", "dxDrawMaterialLine3D", "dxDrawMaterialSectionLine3D", "dxDrawCircle",
  "dxDrawPrimitive", "dxDrawPrimitive3D", "dxDrawMaterialPrimitive", "dxDrawMaterialPrimitive3D",
  "dxCreateTexture", "dxCreateShader", "dxCreateRenderTarget", "dxCreateScreenSource", "dxCreateFont",
  "dxSetRenderTarget", "dxSetShaderValue", "dxSetShaderTessellation", "dxSetBlendMode",
  "dxGetBlendMode", "dxGetTextWidth", "dxGetTextSize", "dxGetFontHeight", "dxGetMaterialSize",
  "dxGetPixelsSize", "dxGetTexturePixels", "dxSetTexturePixels", "dxUpdateScreenSource",
  "dxGetStatus", "dxSetTestMode", "dxConvertPixels", "dxSetAspectRatioAdjustmentEnabled",
  "dxIsAspectRatioAdjustmentEnabled", "dxGetPixelColor", "dxSetPixelColor", "dxGetPixelsFormat",
  "dxSetTextureEdge",
  // GUI
  "guiCreateWindow", "guiCreateButton", "guiCreateLabel", "guiCreateEdit", "guiCreateMemo",
  "guiCreateGridList", "guiCreateTabPanel", "guiCreateTab", "guiCreateCheckBox",
  "guiCreateRadioButton", "guiCreateStaticImage", "guiCreateComboBox", "guiCreateScrollBar",
  "guiCreateScrollPane", "guiCreateProgressBar", "guiCreateBrowser", "guiCreateFont",
  "guiSetVisible", "guiGetVisible", "guiSetText", "guiGetText", "guiSetInputEnabled",
  "guiGetInputEnabled", "guiSetInputMode", "guiGetInputMode", "guiSetPosition", "guiGetPosition",
  "guiSetSize", "guiGetSize", "guiSetEnabled", "guiGetEnabled", "guiSetAlpha", "guiGetAlpha",
  "guiSetFont", "guiGetFont", "guiSetProperty", "guiGetProperty", "guiBringToFront",
  "guiMoveToBack", "guiGetScreenSize", "guiFocus", "guiBlur", "guiGetBrowser",
  "guiGridListAddColumn", "guiGridListAddRow", "guiGridListSetItemText", "guiGridListGetItemText",
  "guiGridListGetSelectedItem", "guiGridListClear", "guiGridListSetItemData",
  "guiGridListGetItemData", "guiWindowSetMovable", "guiWindowSetSizable", "guiLabelSetColor",
  "guiLabelSetHorizontalAlign", "guiEditSetMaxLength", "guiEditSetMasked", "guiMemoSetReadOnly",
  "guiStaticImageLoadImage", "guiCheckBoxSetSelected", "guiCheckBoxGetSelected",
  "guiComboBoxAddItem", "guiComboBoxGetSelected", "guiComboBoxSetSelected",
  "guiComboBoxGetItemText", "guiComboBoxClear", "guiProgressBarSetProgress",
  "guiProgressBarGetProgress",
  // Local player, events, input
  "getLocalPlayer", "triggerServerEvent", "triggerLatentServerEvent", "getCursorPosition",
  "setCursorPosition", "setCursorAlpha", "getCursorAlpha", "getKeyState", "getAnalogControlState",
  "setAnalogControlState", "isMainMenuActive", "isChatBoxInputActive", "isConsoleActive",
  "isTransferBoxActive", "setDevelopmentMode", "getDevelopmentMode", "setWindowFlashing",
  "isMTAWindowActive", "isMTAWindowFocused", "setClipboard", "downloadFile", "getLocalization",
  "isPlayerHudComponentVisible", "getRadioChannel", "setRadioChannel",
  // Sound
  "playSound", "playSound3D", "playSFX", "playSFX3D", "stopSound", "setSoundVolume",
  "getSoundVolume", "setSoundPaused", "setSoundPosition", "getSoundLength", "setSoundMaxDistance",
  "setSoundMinDistance",
  // Browser
  "createBrowser", "loadBrowserURL", "executeBrowserJavascript", "getBrowserURL",
  "injectBrowserMouseMove", "injectBrowserMouseDown", "injectBrowserMouseUp",
  "injectBrowserMouseWheel", "focusBrowser", "isBrowserFocused", "setBrowserRenderingPaused",
  "requestBrowserDomains", "isBrowserDomainBlocked", "resizeBrowser", "toggleBrowserDevTools",
  "getBrowserSource", "navigateBrowserBack", "reloadBrowserPage",
  // Engine
  "engineLoadTXD", "engineImportTXD", "engineLoadDFF", "engineReplaceModel", "engineLoadCOL",
  "engineReplaceCOL", "engineRequestModel", "engineFreeModel", "engineLoadIFP",
  "engineReplaceAnimation", "engineRestoreModel", "engineRestoreCOL", "engineSetModelLODDistance",
  "engineApplyShaderToWorldTexture", "engineRemoveShaderFromWorldTexture",
  "engineGetModelIDFromName", "engineGetModelTextureNames", "engineSetAsynchronousLoading",
  "engineStreamingFreeUpMemory",
  // World and camera
  "processLineOfSight", "isLineOfSightClear", "getGroundPosition", "testLineAgainstWater",
  "getScreenFromWorldPosition", "getWorldFromScreenPosition", "getCameraViewMode",
  "setCameraViewMode", "setCameraClip", "getCameraClip", "setCameraShakeLevel",
  "getCameraShakeLevel", "setCameraFieldOfView", "getCameraFieldOfView", "getCameraGoggleEffect",
  "setCameraGoggleEffect", "createEffect", "createLight", "createSearchLight", "createWeapon",
  // Effects
  "fxAddBlood", "fxAddSparks", "fxAddGunshot", "fxAddWater", "fxAddGlass", "fxAddPunchImpact",
  "fxAddDebris", "fxAddFootSplash", "fxAddBulletImpact", "fxAddTankFire", "fxAddWood",
]);

/**
 * Common built-ins available on both sides. Used so that exporting a built-in
 * (e.g. `<export function="startResource"/>`) is not reported as undefined.
 */
export const SHARED_BUILTINS: ReadonlySet<string> = new Set([
  // Elements
  "getRootElement", "getResourceRootElement", "getResourceDynamicElementRoot", "getElementChildren",
  "getElementChild", "getElementChildrenCount", "getElementParent", "setElementParent",
  "getElementByID", "getElementID", "setElementID", "getElementsByType", "getElementType",
  "isElement", "createElement", "destroyElement", "cloneElement", "getElementData",
  "setElementData", "removeElementData", "hasElementData", "getAllElementData",
  "getElementPosition", "setElementPosition", "getElementRotation", "setElementRotation",
  "getElementVelocity", "setElementVelocity", "getElementModel", "setElementModel",
  "getElementHealth", "setElementHealth", "getElementDimension", "setElementDimension",
  "getElementInterior", "setElementInterior", "setElementFrozen", "isElementFrozen",
  "getElementAlpha", "setElementAlpha", "attachElements", "detachElements",
  "getElementColShape", "isElementWithinColShape", "getElementsWithinColShape",
  "getElementsWithinRange", "createVehicle", "createObject", "createPed", "createMarker",
  "createBlip", "createBlipAttachedTo", "createPickup", "createColSphere", "createColCuboid",
  "createColCircle", "createColRectangle", "createColPolygon", "createColTube", "createRadarArea",
  "createWater", "createProjectile",
  // Resources
  "getThisResource", "getResources", "getResourceName", "getResourceFromName", "getResourceState",
  "getResourceConfig", "getResourceExportedFunctions", "getResourceRootElement", "call",
  "getResourceLoadTime", "getResourceLastStartTime", "getResourceOrganizationalPath",
  // Events, commands, timers
  "addEvent", "addEventHandler", "removeEventHandler", "triggerEvent", "cancelEvent",
  "wasEventCancelled", "getEventHandlers", "addCommandHandler", "removeCommandHandler",
  "executeCommandHandler", "getCommandHandlers", "bindKey", "unbindKey", "isKeyBound",
  "getFunctionsBoundToKey", "setTimer", "killTimer", "resetTimer", "isTimer", "getTimers",
  "getTimerDetails",
  // Players, peds, vehicles, teams
  "getPlayerName", "getPlayerFromName", "getPlayerPing", "getPlayerSerial", "getPlayerMoney",
  "setPlayerMoney", "givePlayerMoney", "takePlayerMoney", "getPlayerTeam", "getPlayerWantedLevel",
  "getPlayerNametagText", "setPlayerNametagText", "getPlayerNametagColor", "setPlayerNametagColor",
  "isPlayerNametagShowing", "setPlayerNametagShowing", "getPedOccupiedVehicle", "isPedInVehicle",
  "getPedWeapon", "getPedTotalAmmo", "getPedSkin", "getVehicleName", "getVehicleNameFromModel",
  "getVehicleModelFromName", "getVehicleOccupant", "getVehicleOccupants", "getVehicleController",
  "getTeamName", "getTeamFromName", "getTeamColor", "getPlayersInTeam", "countPlayersInTeam",
  // Output, camera, input
  "outputChatBox", "outputConsole", "outputDebugString", "showChat", "showCursor",
  "isCursorShowing", "setCameraMatrix", "getCameraMatrix", "setCameraTarget", "getCameraTarget",
  "fadeCamera", "playSoundFrontEnd", "toggleControl", "toggleAllControls", "isControlEnabled",
  "setControlState", "getControlState",
  // World
  "getWeather", "setWeather", "getTime", "setTime", "getGameSpeed", "setGameSpeed", "getGravity",
  "setGravity", "getWaveHeight", "setWaveHeight", "setSkyGradient", "resetSkyGradient",
  "getZoneName", "getDistanceBetweenPoints2D", "getDistanceBetweenPoints3D",
  // Utility
  "getTickCount", "getRealTime", "toJSON", "fromJSON", "md5", "sha256", "hash", "teaEncode",
  "teaDecode", "encodeString", "decodeString", "base64Encode", "base64Decode", "passwordHash",
  "passwordVerify", "getVersion", "fetchRemote", "getColorFromString", "inspect", "iprint",
  "split", "gettok", "utfLen", "utfSub", "utfChar", "utfCode", "pregFind", "pregMatch",
  "pregReplace", "isOOPEnabled", "getUserdataType",
  // Files and XML
  "fileOpen", "fileCreate", "fileExists", "fileDelete", "fileRename", "fileCopy", "fileRead",
  "fileWrite", "fileClose", "fileGetSize", "xmlLoadFile", "xmlCreateFile", "xmlSaveFile",
  "xmlUnloadFile", "xmlNodeGetValue", "xmlNodeSetValue", "xmlNodeGetAttribute",
  "xmlNodeSetAttribute", "xmlNodeGetChildren", "xmlFindChild", "xmlCreateChild",
]);
