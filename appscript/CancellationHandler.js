// Handle cancellation requests
function handleCancellation(params) {
  try {
    console.log('[handleCancellation] Called with params:', JSON.stringify(params));
    
    // Get the event ID from the parameters
    const eventId = params.eventId;
    if (!eventId) {
      throw new Error('No event ID provided');
    }
    
    // Get the calendar
    const calendar = CalendarApp.getCalendarById(AVAILABILITY_CALENDAR_ID);
    if (!calendar) {
      throw new Error('Could not access calendar');
    }
    
    // Try to get the event
    let event;
    try {
      event = calendar.getEventById(eventId);
      console.log('[handleCancellation] Event found:', event ? event.getTitle() : 'null');
    } catch (e) {
      console.error('[handleCancellation] Error retrieving event:', e);
      throw new Error('Event not found or access denied');
    }
    
    if (!event) {
      console.error('[handleCancellation] Event not found for eventId:', eventId);
      throw new Error('Event not found');
    }
    
    // Extract service data from event
    let serviceData = null;
    try {
      const title = event.getTitle();
      const description = event.getDescription();
      // Example: "Booked - John Doe (Voice as Medicine)"
      const match = title.match(/\(([^)]+)\)$/);
      const serviceName = match ? match[1] : '';
      // Try to extract duration and price from description
      let duration = 60, price = 0;
      const durationMatch = description.match(/Duration: (\d+) minutes/);
      if (durationMatch) duration = parseInt(durationMatch[1]);
      const priceMatch = description.match(/Price: \$([\d.]+)/);
      if (priceMatch) price = parseFloat(priceMatch[1]);
      serviceData = {
        serviceId: null, // No ID available
        serviceName,
        serviceDuration: duration,
        servicePrice: price
      };
      console.log('[handleCancellation] Extracted serviceData:', JSON.stringify(serviceData));
    } catch (e) {
      console.error('[handleCancellation] Error extracting service data:', e);
      serviceData = null;
    }
    
    // Get event details for confirmation
    const eventTitle = event.getTitle();
    const eventDate = event.getStartTime().toDateString();
    const eventTime = formatTimeDisplay(event.getStartTime().getHours() + ':' + 
                                      event.getStartTime().getMinutes().toString().padStart(2, '0'));
    
    // Delete the event
    event.deleteEvent();
    console.log('[handleCancellation] Event deleted:', eventId);
    
    // Update the booking sheet if needed
    updateBookingSheet(eventId);
    
    // Return the booking form with serviceData if available
    const template = HtmlService.createTemplateFromFile('BookingForm');
    template.serviceData = serviceData;
    console.log('[handleCancellation] Rendering BookingForm with serviceData:', JSON.stringify(serviceData));
    return template.evaluate()
      .setTitle('Booking Cancelled')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (error) {
    console.error('[handleCancellation] Error:', error);
    
    // Return an error page
    return HtmlService.createHtmlOutput(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Cancellation Error</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body {
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            text-align: center;
          }
          .error {
            background-color: #f8d7da;
            border: 1px solid #f5c6cb;
            color: #721c24;
            padding: 20px;
            border-radius: 8px;
            margin: 30px 0;
          }
          h1 {
            color: #4285f4;
          }
          .btn {
            display: inline-block;
            background-color: #4285f4;
            color: white;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 4px;
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <h1>Cancellation Error</h1>
        
        <div class="error">
          <h2>There was a problem cancelling your appointment</h2>
          <p>${error.message}</p>
        </div>
        
        <p>Please contact us directly to cancel your appointment:</p>
        <p><a href="mailto:info@ericshouseofharmony.com">info@ericshouseofharmony.com</a></p>
        <p>or call <a href="tel:305-767-3370">305-767-3370</a></p>
        
        <a href="https://www.ericshouseofharmony.com/soundhealing" class="btn">Return to Services</a>
      </body>
      </html>
    `)
    .setTitle('Cancellation Error')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
}

// Helper function to update the bookings sheet when an event is cancelled
function updateBookingSheet(eventId) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Bookings");
    if (!sheet) {
      console.log('No Bookings sheet found to update');
      return;
    }
    
    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();
    
    // Start from row 2 to skip headers
    for (let i = 1; i < values.length; i++) {
      const rowEventId = values[i][8]; // Column I with event ID
      
      if (rowEventId === eventId && values[i][7] === "Confirmed") {
        // Update status to Cancelled
        sheet.getRange(i + 1, 8).setValue("Cancelled by client");
        console.log(`Updated booking row ${i + 1} to Cancelled status`);
        break;
      }
    }
  } catch (error) {
    console.error('Error updating booking sheet:', error);
    // Continue even if sheet update fails
  }
}

// Helper function to format time display
function formatTimeDisplay(time24h) {
  if (!time24h) return '';
  
  const [hours24, minutes] = time24h.split(':').map(num => parseInt(num, 10));
  let period = 'AM';
  let hours12 = hours24;
  
  if (hours24 >= 12) {
    period = 'PM';
    hours12 = hours24 === 12 ? 12 : hours24 - 12;
  }
  if (hours12 === 0) hours12 = 12;
  
  return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
} 