sap.ui.define([
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (MessageToast, MessageBox) {
    "use strict";

    function downloadTextFile(filename, content) {
        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    }

    return {

        onGenerateInvoice: async function (oContext) {

            if (!oContext) {
                MessageBox.error("No movie selected.");
                return;
            }

            try {

                const oModel = oContext.getModel();

                // Bound action
                const oAction = oModel.bindContext(
                    "MovieService.GenerateInvoice(...)",
                    oContext
                );

                await oAction.execute();

                const oResult = oAction.getBoundContext().getObject();
                const sInvoiceText = (oResult && typeof oResult === "object" && "value" in oResult)
                    ? oResult.value
                    : String(oResult || "");

                const sMovieTitle = (oContext.getProperty("title") || "Movie").trim().replace(/\s+/g, "_");
                downloadTextFile(`Invoice_${sMovieTitle}.txt`, sInvoiceText);

                if (typeof oContext.refresh === "function") {
                    await oContext.refresh();
                }

                MessageToast.show("Invoice downloaded successfully!");

            } catch (err) {

                console.error("Invoice Generation Error:", err);

                MessageBox.error(err?.message || "Failed to generate invoice.");

            }

        }

    };

});