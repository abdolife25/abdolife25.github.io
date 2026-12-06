# Source of the Brevo email templates (#1 confirmation, #3 welcome). Run: python3 build.py, then paste doi.html / welcome.html into Brevo's HTML editor.
# Builds the two Brevo email templates (Brevo tags inside) and preview copies with sample values.
SITE = "https://www.voyagelo.com"
INK, ACC, SUN, MIST, MUTE, LINE = "#10233f", "#0a6f6a", "#ffc83d", "#eef4f3", "#51627a", "#d6dfe3"
FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

def shell(preheader, label, title, intro, button_html, after_html):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>Voyagelo</title>
<style>
 @media (max-width:620px){{ .card{{width:100%!important}} .px{{padding-left:22px!important;padding-right:22px!important}} .h1{{font-size:26px!important}} .hero{{height:auto!important}} }}
 a{{color:{ACC}}}
</style></head>
<body style="margin:0;padding:0;background:{MIST};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{MIST}">{preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{MIST};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" class="card" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid {LINE};">
 <tr><td class="px" style="padding:22px 36px 18px;">
  <a href="{SITE}/?utm_source=brevo&utm_medium=email&utm_campaign=logo" style="text-decoration:none"><img src="{SITE}/images/brand/email-logo.png" width="198" height="40" alt="Voyagelo" style="display:block;border:0;width:198px;height:40px;"></a>
 </td></tr>
 <tr><td style="padding:0;position:relative;">
  <img class="hero" src="{SITE}/images/email/{HERO}.jpg" width="600" height="200" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
 </td></tr>
 <tr><td class="px" style="padding:26px 36px 6px;font-family:{FONT};">
  <span style="display:inline-block;background:{SUN};color:{INK};font-weight:800;font-size:12px;letter-spacing:.04em;padding:6px 10px;border-radius:6px;">{label}</span>
  <h1 class="h1" style="margin:14px 0 10px;font-size:30px;line-height:1.15;color:{INK};font-weight:800;">{title}</h1>
  <p style="margin:0 0 22px;font-size:16px;line-height:1.6;color:{INK};">{intro}</p>
 </td></tr>
 <tr><td class="px" style="padding:0 36px 8px;">{button_html}</td></tr>
 <tr><td class="px" style="padding:8px 36px 28px;font-family:{FONT};">{after_html}</td></tr>
 <tr><td style="background:{INK};padding:22px 36px;font-family:{FONT};" class="px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
   <td width="44" valign="middle"><img src="{SITE}/images/brand/email-mark-white.png" width="40" height="22" alt="" style="display:block;border:0;width:40px;height:22px;"></td>
   <td valign="middle" style="font-size:13px;line-height:1.5;color:#c9d6df;">
    <b style="color:#ffffff;">Voyagelo</b> &middot; budget trips priced in US dollars<br>
    <a href="{SITE}/?utm_source=brevo&utm_medium=email&utm_campaign=footer" style="color:#ffffff;">voyagelo.com</a> &middot; <a href="mailto:contact@voyagelo.com" style="color:#ffffff;">contact@voyagelo.com</a>
   </td></tr></table>
  __FOOTNOTE__
 </td></tr>
</table>
</td></tr></table>
</body></html>"""

def button(href, text):
    return f"""<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:{ACC};border-radius:10px;">
<a href="{href}" style="display:inline-block;padding:15px 26px;font-family:{FONT};font-size:17px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:10px;">{text}</a>
</td></tr></table>"""

def rows(items):
    r = ''.join(f"""<tr><td width="30" valign="top" style="padding:7px 0;"><span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:11px;background:{MIST};color:{ACC};font-weight:800;font-size:13px;">&#10003;</span></td>
<td style="padding:7px 0;font-size:15px;line-height:1.5;color:{INK};">{t}</td></tr>""" for t in items)
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0">{r}</table>'

NAME = '{% if contact.FIRSTNAME %}Hi {{ contact.FIRSTNAME }},{% else %}Hi there,{% endif %}'
DEST_PLAN = '{% if contact.DESTINATION %}your {{ contact.DESTINATION }} trip plan{% else %}your trip plan{% endif %}'
DEST_TITLE = '{% if contact.DESTINATION %}Your {{ contact.DESTINATION }} trip plan{% else %}Your trip plan{% endif %}'

PLACES = {"Balearic Islands":"balearic-islands","Canary Islands":"canary-islands","Cancun Riviera Maya":"cancun-riviera-maya","Croatia":"croatia","Dubai":"dubai","Egypt":"egypt","Greece":"greece","India":"india","Italy":"italy","Japan":"japan","Mexico":"mexico","Portugal":"portugal","Spain":"spain"}
HERO = ''.join(('{% if ' if i == 0 else '{% elif ') + f'contact.DESTINATION == "{n}" %}}{k}' for i, (n, k) in enumerate(PLACES.items())) + '{% else %}default{% endif %}'
# 1) Double opt-in confirmation. Brevo saves the form's name and destination only AFTER the click,
# so this email cannot be personal: one photo strip and neutral wording.
doi = shell(
    preheader="One click and your trip plan is on its way.",
    label="ONE LAST STEP",
    title="Confirm your email",
    intro="One click and we send you your personal trip plan, built from the settings you picked: what your trip really costs in US dollars, flights from your city, the best and cheapest months, booking links and a before-you-go checklist.",
    button_html=button("{{ doubleoptin }}", "Yes, send my trip plan"),
    after_html=f'<p style="margin:0;font-size:13px;line-height:1.6;color:{MUTE};">After this we send the cheapest trips once a month. Unsubscribe in one click any time.<br>Didn\'t sign up on voyagelo.com? Ignore this email and you won\'t hear from us.</p>',
).replace('__FOOTNOTE__', '')

# 2) Welcome email with the reader's own plan
PLAN = '{% if contact.PLAN_URL %}{{ contact.PLAN_URL }}&utm_source=brevo&utm_medium=email&utm_campaign=welcome-plan{% else %}' + SITE + '/tools/trip-cost-radar.html?utm_source=brevo&utm_medium=email&utm_campaign=welcome-plan{% endif %}'
BTN = '{% if contact.DESTINATION %}Open my {{ contact.DESTINATION }} trip plan{% else %}Open my trip plan{% endif %}'
welcome = shell(
    preheader="Costs, flights and the best months.",
    label="YOUR BUDGET TRIP PLAN",
    title=DEST_TITLE + " is ready",
    intro=f"{NAME} here is {DEST_PLAN}, built from the settings you picked on our Trip cost radar: your nights, your group, your budget style, flights from your city and your travel month.",
    button_html=button(PLAN, BTN) + f'<p style="margin:10px 0 0;font-family:{FONT};font-size:13px;color:{MUTE};">Tip: on the plan, tap <b>Download PDF</b> to keep it on your phone.</p>',
    after_html=f'<p style="margin:14px 0 8px;font-size:13px;font-weight:800;letter-spacing:.04em;color:{MUTE};">INSIDE YOUR PLAN</p>'
      + rows(["What your trip costs for your nights and group, and where every $100 goes",
              "Flights from your city and how your budget fits",
              "The best and cheapest months to go, with your month marked",
              "Booking links we trust, tips and a before-you-go checklist"])
      + f'<p style="margin:22px 0 0;font-size:15px;line-height:1.6;color:{INK};">Next: once a month we send you the cheapest trips, priced in US dollars. Reply to this email any time, a real person reads it.</p>',
).replace('__FOOTNOTE__', f'<p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#9fb1bf;">You get this because you asked for a trip plan on voyagelo.com. <a href="{{{{ unsubscribe }}}}" style="color:#c9d6df;">Unsubscribe</a></p>')

doi = doi.replace(HERO, 'default'); welcome = welcome.replace('{HERO}', HERO)
open('doi.html', 'w').write(doi); open('welcome.html', 'w').write(welcome)
# previews with sample values
import re
def preview(s, name, dest, url):
    s = s.replace('{{ doubleoptin }}', '#').replace('{{ unsubscribe }}', '#')
    for tag, val in [('FIRSTNAME', name), ('DESTINATION', dest), ('PLAN_URL', url)]:
        s = re.sub(r'\{% if contact.' + tag + r' %\}(.*?)\{% else %\}.*?\{% endif %\}', r'\1' if val else '', s, flags=re.S) if val else re.sub(r'\{% if contact.' + tag + r' %\}.*?\{% else %\}(.*?)\{% endif %\}', r'\1', s, flags=re.S)
        s = s.replace('{{ contact.' + tag + ' }}', val or '')
    s = re.sub(r'\{% if contact.DESTINATION == .*?\{% endif %\}', (PLACES.get(dest) or 'default'), s, flags=re.S)
    return s.replace(SITE + '/images', '../../voyagelo-site/public/images')
open('preview-doi.html', 'w').write(preview(doi, 'Sara', 'Greece', 'x'))
open('preview-welcome.html', 'w').write(preview(welcome, 'Sara', 'Greece', SITE + '/plans/greece.html?n=8&t=2'))
open('preview-welcome-noname.html', 'w').write(preview(welcome, '', '', ''))
print('ok')
