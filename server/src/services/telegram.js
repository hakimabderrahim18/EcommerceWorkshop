function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendOrderTelegramNotification(order) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return {
      ok: false,
      error: 'TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID non configuré.',
    };
  }

  const dateStr = new Intl.DateTimeFormat('fr-DZ', {
    timeZone: 'Africa/Algiers',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(order.createdAt));

  const message = [
    `<b>NOUVELLE COMMANDE ATELIER</b>`,
    ``,
    `<b>Produit :</b> ${escapeHtml(order.productName)}`,
    `<b>Quantité :</b> ${order.quantity}`,
    `<b>Sous-total :</b> ${(order.subtotal || order.totalAmount).toLocaleString('fr-FR')} DA`,
    `<b>Livraison :</b> ${(order.deliveryFee || 0).toLocaleString('fr-FR')} DA`,
    `<b>Total à payer :</b> ${order.totalAmount.toLocaleString('fr-FR')} DA`,
    ``,
    `<b>Client :</b> ${escapeHtml(order.customerName)}`,
    `<b>Téléphone :</b> ${escapeHtml(order.phone)}`,
    `<b>Wilaya :</b> ${escapeHtml(order.wilaya)}`,
    `<b>Adresse :</b> ${escapeHtml(order.address)}`,
    `<b>Note :</b> ${order.note ? escapeHtml(order.note) : 'Aucune'}`,
    `<b>Date :</b> ${dateStr}`,
  ].join('\n');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text();
      return { ok: false, error: `HTTP ${response.status}: ${errBody}` };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || 'Erreur réseau Telegram' };
  }
}
