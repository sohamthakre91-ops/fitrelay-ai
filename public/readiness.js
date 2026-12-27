export const warning="Don’t train through these symptoms. Check with a doctor before exercising."
export function needsCare(text){
  const s=text.normalize('NFKC').toLowerCase().replace(/[\u200b-\u200d]/g,'')
  if(/pain|hurt|\bach(?:e|ing)|(?:back|head|stomach|tooth)ache|injur|sprain|strain(?:ed)? muscle|dizz|vertigo|light[ -]?headed|faint|room is spinning|chest(?! (?:day|workout|press|session)\b)/.test(s))return true
  return /seena|seene|sina\b|sine me|dard|darad|chak+[ae]r|sarr? ghum|sar ghoom|chot|choṭ|ghoom|ghum raha|moch|peeda|takleef|दर्द|दरद|पीडा|पीड़ा|चोट|चक्कर|चकर|सीन[ेा]|छाती|चक्कर|दुखत|दुखापत|जखम|भोवळ|ব্যথা|আঘাত|মাথা ঘুর|বুক|வலி|காயம்|மயக்கம்|தலைசுற்ற|மார்பு|నొప్పి|గాయం|తల తిర|ఛాతి|ನೋವು|ಗಾಯ|ತಲೆ ಸುತ್ತ|ಎದೆ|വേദന|പരിക്ക്|തലകറ|നെഞ്ച്|દુખ|ઈજા|ચક્કર|છાતી|ਦਰਦ|ਸੱਟ|ਚੱਕਰ|ਛਾਤੀ|ଯନ୍ତ୍ରଣା|ଆଘାତ|ମୁଣ୍ଡ ବୁଲ|ଛାତି/u.test(s)
}
