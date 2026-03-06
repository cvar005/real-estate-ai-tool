import React, { useState } from 'react';
import { Copy, CheckCircle2, Upload, FileText, MessageSquare, Sparkles, Image as ImageIcon, Zap } from 'lucide-react';

export default function RealEstateAITool() {
  const [activeTab, setActiveTab] = useState('converter');
  const [rawInput, setRawInput] = useState('');
  const [convertedData, setConvertedData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');

  // Plantillas de respuestas comunes
  const responseTemplates = [
    {
      id: 'disponibilidad',
      title: '¿Está disponible?',
      text: '¡Hola! Sí, esta propiedad está disponible. ¿Te gustaría agendar una visita o necesitas más información? 😊'
    },
    {
      id: 'precio',
      title: 'Consulta de precio',
      text: 'El precio de esta propiedad es el que aparece publicado. Si estás interesado/a, podemos coordinar una visita para que la conozcas personalmente. ¿Qué te parece?'
    },
    {
      id: 'visita',
      title: 'Agendar visita',
      text: '¡Perfecto! Para agendar tu visita necesito tu nombre completo y disponibilidad de horario. Normalmente coordinamos visitas de lunes a sábado de 9am a 5pm. ¿Qué día te vendría mejor?'
    },
    {
      id: 'documentos',
      title: 'Documentos necesarios',
      text: 'Para iniciar el proceso necesitarás: DPI, constancia de ingresos o estados de cuenta bancarios (últimos 3 meses), y referencias personales. Te puedo enviar la lista completa por WhatsApp si gustas.'
    },
    {
      id: 'financiamiento',
      title: 'Opciones de financiamiento',
      text: 'Trabajamos con los principales bancos del país. El enganche típicamente es del 20-30% y puedes financiar el resto hasta 20 años. ¿Ya tienes precalificación bancaria o te gustaría que te oriente con el proceso?'
    },
    {
      id: 'ocret',
      title: '¿Qué es OCRET?',
      text: 'OCRET es la Oficina de Control de Reservas Territoriales. Es una institución que regula las ventas de inmuebles en Guatemala para proteger a los compradores. Todas nuestras propiedades están debidamente registradas.'
    }
  ];

  const handleConvert = async () => {
    if (!rawInput.trim()) {
      alert('Por favor ingresa la información de la propiedad');
      return;
    }

    setIsProcessing(true);
    
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: `Eres un asistente experto en bienes raíces. Analiza la siguiente información raw de una propiedad y extrae los datos en formato JSON estructurado.

INFORMACIÓN RAW:
${rawInput}

Extrae y devuelve ÚNICAMENTE un objeto JSON válido (sin texto adicional, sin markdown, sin backticks) con esta estructura exacta:
{
  "titulo": "título atractivo de la propiedad",
  "descripcion": "descripción completa y atractiva para ventas",
  "habitaciones": número,
  "baños": número,
  "parqueos": número,
  "m2_construccion": número,
  "m2_terreno": número,
  "ubicacion": "ubicación completa",
  "precio": "precio con formato (ej: Q850,000 o $110,000)",
  "tipo": "casa|apartamento|terreno|penthouse|otro"
}

Si algún dato no está disponible, usa null. Asegúrate de que los números sean números, no strings.`
            }
          ]
        })
      });

      const data = await response.json();
      const responseText = data.content.find(item => item.type === 'text')?.text || '';
      
      // Limpiar la respuesta de markdown si existe
      const cleanedText = responseText.replace(/```json|```/g, '').trim();
      
      try {
        const parsedData = JSON.parse(cleanedText);
        setConvertedData(parsedData);
      } catch (parseError) {
        console.error('Error parsing JSON:', parseError);
        alert('Hubo un error al procesar los datos. Por favor intenta de nuevo.');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Hubo un error al procesar la información. Verifica tu conexión e intenta de nuevo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setIsProcessing(true);

    try {
      // Convertir imagen a base64
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: file.type,
                    data: base64Data
                  }
                },
                {
                  type: "text",
                  text: "Por favor extrae TODO el texto que veas en esta imagen. Si es información de una propiedad, organízala de manera clara. Devuelve únicamente el texto extraído, sin comentarios adicionales."
                }
              ]
            }
          ]
        })
      });

      const data = await response.json();
      const text = data.content.find(item => item.type === 'text')?.text || '';
      setExtractedText(text);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al procesar la imagen. Intenta de nuevo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateWhatsAppText = () => {
    if (!convertedData) return '';
    
    return `🏡 *${convertedData.titulo}*

📍 *Ubicación:* ${convertedData.ubicacion || 'No especificada'}

✨ *Características:*
${convertedData.habitaciones ? `🛏️ ${convertedData.habitaciones} habitaciones` : ''}
${convertedData.baños ? `🚿 ${convertedData.baños} baños` : ''}
${convertedData.parqueos ? `🚗 ${convertedData.parqueos} parqueos` : ''}
${convertedData.m2_construccion ? `📐 ${convertedData.m2_construccion} m² de construcción` : ''}
${convertedData.m2_terreno ? `🌳 ${convertedData.m2_terreno} m² de terreno` : ''}

📝 *Descripción:*
${convertedData.descripcion}

💰 *Precio:* ${convertedData.precio || 'Consultar'}

¿Te interesa conocer más detalles o agendar una visita? ¡Escríbeme! 😊`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-600 to-purple-600 p-3 rounded-xl">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Asistente IA para Bienes Raíces</h1>
              <p className="text-sm text-gray-600">Automatiza tu trabajo y ahorra horas cada día</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-6xl mx-auto px-4 mt-6">
        <div className="flex gap-2 bg-white p-2 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
          <button
            onClick={() => setActiveTab('converter')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
              activeTab === 'converter'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Zap className="w-4 h-4" />
            Convertir Info
          </button>
          <button
            onClick={() => setActiveTab('extractor')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
              activeTab === 'extractor'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Foto/PDF a Texto
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
              activeTab === 'templates'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Respuestas Rápidas
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* TAB 1: Convertir Info */}
        {activeTab === 'converter' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Section */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Información Raw</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Pega aquí la información de la propiedad (texto, datos desordenados, lo que sea)
              </p>
              <textarea
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="Ejemplo:&#10;Casa en venta zona 10&#10;3 cuartos 2 baños&#10;200m2 construccion&#10;250m2 terreno&#10;2 parqueos&#10;Q850000&#10;muy bonita cerca de todo"
                className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all resize-none font-mono text-sm"
              />
              <button
                onClick={handleConvert}
                disabled={isProcessing}
                className="w-full mt-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    Procesando...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Convertir con IA
                  </>
                )}
              </button>
            </div>

            {/* Output Section */}
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <h2 className="text-xl font-bold text-gray-900">Resultado Estructurado</h2>
              </div>
              
              {convertedData ? (
                <div className="space-y-4">
                  {/* Vista estructurada */}
                  <div className="bg-gray-50 p-4 rounded-lg space-y-3 border border-gray-200">
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">Título</label>
                      <p className="text-lg font-bold text-gray-900">{convertedData.titulo}</p>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">Descripción</label>
                      <p className="text-sm text-gray-700">{convertedData.descripcion}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {convertedData.habitaciones && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">Habitaciones</label>
                          <p className="font-semibold text-gray-900">{convertedData.habitaciones}</p>
                        </div>
                      )}
                      {convertedData.baños && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">Baños</label>
                          <p className="font-semibold text-gray-900">{convertedData.baños}</p>
                        </div>
                      )}
                      {convertedData.parqueos && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">Parqueos</label>
                          <p className="font-semibold text-gray-900">{convertedData.parqueos}</p>
                        </div>
                      )}
                      {convertedData.m2_construccion && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">m² Construcción</label>
                          <p className="font-semibold text-gray-900">{convertedData.m2_construccion}</p>
                        </div>
                      )}
                      {convertedData.m2_terreno && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">m² Terreno</label>
                          <p className="font-semibold text-gray-900">{convertedData.m2_terreno}</p>
                        </div>
                      )}
                      {convertedData.tipo && (
                        <div className="bg-white p-2 rounded border border-gray-200">
                          <label className="text-xs text-gray-500">Tipo</label>
                          <p className="font-semibold text-gray-900 capitalize">{convertedData.tipo}</p>
                        </div>
                      )}
                    </div>
                    {convertedData.ubicacion && (
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase">Ubicación</label>
                        <p className="text-sm text-gray-700">{convertedData.ubicacion}</p>
                      </div>
                    )}
                    {convertedData.precio && (
                      <div className="bg-green-50 p-3 rounded-lg border-2 border-green-200">
                        <label className="text-xs font-semibold text-green-700 uppercase">Precio</label>
                        <p className="text-2xl font-bold text-green-700">{convertedData.precio}</p>
                      </div>
                    )}
                  </div>

                  {/* Botón Copy WhatsApp */}
                  <button
                    onClick={() => copyToClipboard(generateWhatsAppText())}
                    className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        ¡Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5" />
                        Copiar para WhatsApp
                      </>
                    )}
                  </button>

                  {/* Preview WhatsApp */}
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="text-xs font-semibold text-gray-500 uppercase mb-2 block">Preview WhatsApp</label>
                    <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">{generateWhatsAppText()}</pre>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Los datos convertidos aparecerán aquí</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Foto/PDF a Texto */}
        {activeTab === 'extractor' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Upload className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">Subir Imagen o PDF</h2>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Sube una foto de un WhatsApp, screenshot o cualquier imagen con texto
              </p>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-all">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <ImageIcon className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 font-medium">Click para seleccionar archivo</p>
                  <p className="text-sm text-gray-500 mt-2">Fotos o PDFs</p>
                </label>
              </div>

              {imageFile && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800">
                    ✓ Archivo: <span className="font-semibold">{imageFile.name}</span>
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-green-600" />
                <h2 className="text-xl font-bold text-gray-900">Texto Extraído</h2>
              </div>

              {extractedText ? (
                <div className="space-y-4">
                  <textarea
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                    className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all resize-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => copyToClipboard(extractedText)}
                      className="bg-blue-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      Copiar Texto
                    </button>
                    <button
                      onClick={() => {
                        setRawInput(extractedText);
                        setActiveTab('converter');
                      }}
                      className="bg-purple-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-purple-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      Convertir →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">
                  <div className="text-center">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>El texto extraído aparecerá aquí</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Respuestas Rápidas */}
        {activeTab === 'templates' && (
          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-6">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">Respuestas Comunes</h2>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Click en cualquier respuesta para copiarla y pegarla en WhatsApp o Messenger
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {responseTemplates.map((template) => (
                <div
                  key={template.id}
                  className="border-2 border-gray-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all cursor-pointer"
                  onClick={() => {
                    copyToClipboard(template.text);
                    setSelectedTemplate(template.id);
                    setTimeout(() => setSelectedTemplate(''), 2000);
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">{template.title}</h3>
                    {selectedTemplate === template.id ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                    ) : (
                      <Copy className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-3">{template.text}</p>
                </div>
              ))}
            </div>

            {/* Sección de información útil */}
            <div className="mt-8 border-t-2 border-gray-200 pt-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">📚 Información de Referencia Rápida</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2">OCRET - Guatemala</h4>
                  <p className="text-sm text-blue-800">
                    La Oficina de Control de Reservas Territoriales protege a compradores de inmuebles. 
                    Toda venta debe registrarse. Verifica que la propiedad esté inscrita en OCRET antes de comprar.
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-semibold text-green-900 mb-2">Impuestos en Guatemala</h4>
                  <p className="text-sm text-green-800">
                    • IVA: 12% sobre comisiones<br/>
                    • IUSI: 0.2-0.9% anual sobre valor del inmueble<br/>
                    • Impuesto de transferencia: 3% del valor de venta
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer con tips */}
      <div className="max-w-6xl mx-auto px-4 py-6 mb-6">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
          <h3 className="text-lg font-bold mb-2">💡 Tips de Uso</h3>
          <ul className="text-sm space-y-1 opacity-90">
            <li>• Puedes pegar información desordenada y la IA la organizará automáticamente</li>
            <li>• Sube fotos de WhatsApp o screenshots para extraer el texto sin escribir</li>
            <li>• Guarda estas respuestas comunes en tu teléfono para responder aún más rápido</li>
            <li>• El botón "Copiar para WhatsApp" te da el formato perfecto listo para pegar</li>
          </ul>
        </div>
      </div>
    </div>
  );
}