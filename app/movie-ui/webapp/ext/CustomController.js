sap.ui.define([
    "sap/ui/core/mvc/ControllerExtension",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (ControllerExtension, MessageToast, MessageBox) {
    "use strict";

    return ControllerExtension.extend("movieui.ext.CustomController", {
        
        onDownloadInvoice: async function () {
            const oView = this.base.getView();
            const oBindingContext = oView.getBindingContext();
            const oModel = oView.getModel();
            
            // Get the ID of the currently open Movie
            const sMovieId = oBindingContext.getProperty("ID");

            try {
                // Call the CAP action using OData V4 API
                const oAction = oModel.bindContext(`/Movies(ID=${sMovieId},IsActiveEntity=true)/MovieService.GenerateInvoice(...)`);
                await oAction.invoke();

                // Get the returned string from CAP
                const oContext = oAction.getBoundContext();
                const sInvoiceText = oContext.getObject().value || oContext.getObject();

                // Create a Blob (a file-like object) from the text
                const blob = new Blob([sInvoiceText], { type: "text/plain;charset=utf-8" });
                
                // Create a temporary download link and click it
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `Invoice_${sMovieId}.txt`;
                document.body.appendChild(link);
                link.click();
                
                // Clean up
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);

                MessageToast.show("Invoice downloaded successfully!");
            } catch (oError) {
                MessageBox.error("Failed to generate invoice. Please check the console.");
                console.error(oError);
            }
        }
    });
});