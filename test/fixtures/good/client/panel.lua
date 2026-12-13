-- A local helper named like a server function shadows it.
local function dbQuery(sql)
    return sql
end

local window = guiCreateWindow(0.3, 0.3, 0.4, 0.4, "Panel", true)
guiSetVisible(window, false)
triggerServerEvent("onPanelOpened", localPlayer, dbQuery("x"))
