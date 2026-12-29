sap.ui.define([
    "sap/ui/core/mvc/ControllerExtension",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (ControllerExtension, MessageToast, MessageBox) {
    "use strict";

    return ControllerExtension.extend("movie.movieui.ext.controller.ObjectPageExt", {
        
        onGenerateInvoice: async function () {
            const oView = this.base.getView();
            const oBindingContext = oView.getBindingContext();
            const oModel = oView.getModel();
            
            if (!oBindingContext) {
                MessageBox.error("No movie selected.");
                return;
            }

            try {
                // Safely get the exact path of the current Movie (handles draft automatically)
                const sPath = oBindingContext.getPath();
                
                // Call the bound CAP action using OData V4 API
                const oAction = oModel.bindContext("MovieService.GenerateInvoice(...)", oBindingContext);
                await oAction.execute();

                // Get the returned string from CAP
                const oContext = oAction.getBoundContext();
                const oResult = oContext.getObject();
                const sInvoiceText = (oResult && typeof oResult === "object" && "value" in oResult)
                    ? oResult.value
                    : String(oResult || "");

                // Create a Blob (a file-like object) from the text
                const blob = new Blob([sInvoiceText], { type: "text/plain;charset=utf-8" });
                
                // Create a temporary download link and click it to trigger the browser download
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                
                // Set the file name dynamically
                const sMovieTitle = (oBindingContext.getProperty("title") || "Movie").trim().replace(/\s+/g, "_");
                link.download = `Invoice_${sMovieTitle}.txt`;
                
                document.body.appendChild(link);
                link.click();
                
                // Clean up the DOM
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);

                if (typeof oBindingContext.refresh === "function") {
                    await oBindingContext.refresh();
                }

                MessageToast.show("Invoice downloaded successfully!");
            } catch (oError) {
                MessageBox.error("Failed to generate invoice.");
                console.error("Invoice Generation Error:", oError);
            }
        }
    });
});