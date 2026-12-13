local screenW, screenH = guiGetScreenSize()

addEventHandler("onClientRender", root, function()
    dxDrawText(formatMoney(getPlayerMoney(localPlayer)), screenW - 200, 20)
end)
