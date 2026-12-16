import { useState, useEffect, useRef } from 'react';
import { Camera as CameraIcon, RefreshCw, Check, X, Play, StopCircle, Brain, Zap } from 'lucide-react';
import { useProducts, useAddProduct, useAddToCart } from '../hooks';
import { processImage } from '../services/ocrService';
import { aiAnalysisService } from '../services/aiAnalysisService';
import { CameraStatus, OCRStatus, LabelData } from '../types';
import LabelForm from '../components/LabelForm';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/calculations';
import { toast } from 'react-hot-toast';

export default function Camera() {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [ocrStatus, setOcrStatus] = useState<OCRStatus>('idle');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processedData, setProcessedData] = useState<LabelData | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isUsingAI, setIsUsingAI] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Hooks para adicionar produto e adicionar ao carrinho
  const addProduct = useAddProduct();
  const addToCart = useAddToCart();

  // Verificar permissão da câmera e iniciar stream
  useEffect(() => {
    checkCameraPermission();

    return () => {
      // Cleanup: parar a câmera quando o componente for desmontado
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const checkCameraPermission = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error('Câmera não suportada neste navegador');
        setCameraStatus('error');
        return;
      }

      const userStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(userStream);
      setCameraStatus('ready');

      // Atribuir o stream ao elemento de vídeo
      if (videoRef.current) {
        videoRef.current.srcObject = userStream;
        videoRef.current.play();
      }
    } catch (error) {
      console.error('Erro ao acessar câmera:', error);
      toast.error('Precisamos permissão para usar a câmera');
      setCameraStatus('error');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraStatus('idle');
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Definir dimensões do canvas baseadas no vídeo
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Desenhar o frame atual do vídeo no canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Converter para data URL (base64)
      const dataURL = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedImage(dataURL);

      // Parar a câmera após captura
      stopCamera();
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setProcessedData(null);
    setShowConfirmation(false);
    setOcrStatus('idle');
  };

  const processCapturedImage = async () => {
    if (!capturedImage) return;

    setOcrStatus('processing');

    try {
      // Converter base64 para File para o serviço OCR
      const response = await fetch(capturedImage);
      const blob = await response.blob();
      const file = new File([blob], 'label.jpg', { type: 'image/jpeg', lastModified: Date.now() });

      if (isUsingAI) {
        // Usar serviço de análise avançada via IA
        const aiResult = await aiAnalysisService.analyzeImage(file, (m) => {
          console.log(`AI Analysis: ${m.status} - ${Math.round(m.progress * 100)}%`);
        });
        setProcessedData(aiAnalysisService.toLabelData(aiResult));
      } else {
        // Usar OCR padrão
        const data = await processImage(file, (m) => {
          console.log(`OCR: ${m.status} - ${Math.round(m.progress * 100)}%`);
        });
        setProcessedData(data);
      }

      setShowConfirmation(true);
      setOcrStatus('completed');
      toast.success(`Imagem processada com sucesso! ${isUsingAI ? 'Análise avançada' : 'OCR padrão'}`);
    } catch (error: any) {
      console.error('Erro no processamento:', error);
      // Mostrar mensagem de erro mais específica
      if (error.message?.includes('nome do produto')) {
        toast.error('Não reconhecemos o nome do produto. Tente refazer a foto com melhor iluminação.');
      } else if (error.message?.includes('API')) {
        toast.error('Problema com o reconhecimento de texto. Verifique a imagem e tente novamente.');
      } else {
        toast.error(error.message || 'Erro ao processar imagem. Tente novamente.');
      }
      setOcrStatus('error');
    }
  };

  const handleConfirmProduct = async (data: LabelData) => {
    if (!data.price) {
      toast.error('Preço é obrigatório');
      return;
    }

    try {
      const productId = await addProduct.mutateAsync(data);
      await addToCart.mutateAsync({ productId: String(productId), price: data.price! });
      toast.success('Produto adicionado ao carrinho!');
      setShowConfirmation(false);
      setCapturedImage(null);
      setProcessedData(null);
    } catch (error) {
      console.error('Erro ao adicionar produto:', error);
    }
  };

  const handleCancel = () => {
    setShowConfirmation(false);
    setCapturedImage(null);
    setProcessedData(null);
  };

  const isProcessing = cameraStatus === 'capturing' || ocrStatus === 'processing';

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Leitor de Etiquetas</h2>

      {/* Área visual: mostra o <video> ao vivo OU a <img> capturada */}
      <div className="w-full aspect-[4/3] bg-black rounded-xl overflow-hidden my-4">
        {!capturedImage ? (
          <>
            {/* Video ao vivo */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ display: cameraStatus === 'ready' ? 'block' : 'none' }}
            />

            {/* Placeholder quando não há stream */}
            {cameraStatus === 'idle' && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <div className="text-center space-y-3">
                  <CameraIcon className="w-12 h-12 text-gray-400 mx-auto" />
                  <p className="text-gray-300">Clique em "Capturar Imagem" para iniciar</p>
                </div>
              </div>
            )}

            {/* Loading quando aguardando câmera */}
            {cameraStatus === 'ready' && !videoRef.current?.srcObject && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <LoadingSpinner />
              </div>
            )}
          </>
        ) : (
          <img
            src={capturedImage}
            alt="Etiqueta capturada"
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Canvas invisível para captura */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Botão Inicial / Estado Idle */}
      {cameraStatus === 'idle' && (
        <button
          onClick={checkCameraPermission}
          className="w-full bg-blue-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
        >
          <Play className="w-5 h-5" />
          <span>Capturar Imagem</span>
        </button>
      )}

      {/* Botão Tirar Foto - quando câmera está aberta */}
      {cameraStatus === 'ready' && !capturedImage && (
        <button
          onClick={captureImage}
          disabled={isProcessing}
          className="w-full bg-green-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <CameraIcon className="w-5 h-5" />
          <span>Tirar Foto</span>
        </button>
      )}

      {/* Botão Parar Câmera - quando câmera está aberta */}
      {cameraStatus === 'ready' && !capturedImage && (
        <button
          onClick={stopCamera}
          className="w-full bg-gray-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-700 transition-colors"
        >
          <StopCircle className="w-5 h-5" />
          <span>Parar Câmera</span>
        </button>
      )}

      {/* Processing View */}
      {capturedImage && !showConfirmation && ocrStatus === 'processing' && (
        <div className="space-y-4">
          <LoadingSpinner text="Processando imagem..." />
        </div>
      )}

      {/* Toggle entre OCR e IA */}
      {capturedImage && !showConfirmation && ocrStatus === 'completed' && processedData && (
        <div className="bg-gray-100 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Modo de Análise</span>
            <div className="flex items-center bg-white rounded-lg p-1">
              <button
                onClick={() => setIsUsingAI(false)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  !isUsingAI
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-1">
                  <Zap className="w-4 h-4" />
                  <span>OCR Padrão</span>
                </div>
              </button>
              <button
                onClick={() => setIsUsingAI(true)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  isUsingAI
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-1">
                  <Brain className="w-4 h-4" />
                  <span>IA Avançada</span>
                </div>
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {isUsingAI
              ? 'Análise avançada com heurísticas de reconhecimento de preços e unidades'
              : 'Reconhecimento padrão de texto da etiqueta'
            }
          </p>
        </div>
      )}

      {/* Processed Image Preview */}
      {capturedImage && !showConfirmation && ocrStatus === 'completed' && processedData && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4">
            <img
              src={capturedImage}
              alt="Preview da imagem"
              className="w-full h-48 object-cover rounded-lg mb-3"
            />
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-sm text-gray-600 mb-1">Texto detectado:</p>
              <p className="text-sm font-mono break-all">{processedData.rawText}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-gray-600">Nome detectado</p>
              <p className="font-medium text-gray-900">{processedData.productName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Preço</p>
              <p className="font-medium text-green-600">
                {processedData.price ? formatCurrency(processedData.price, 'BRL') : 'Não detectado'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Confiança</p>
              <p className="font-medium text-gray-900">{processedData.confidence.toFixed(1)}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Form */}
      {showConfirmation && processedData && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
            <Check className="w-5 h-5 text-green-600" />
            Confirmar Produto
          </h3>
          <LabelForm
            initialData={processedData}
            onSubmit={handleConfirmProduct}
            onCancel={handleCancel}
          />
        </div>
      )}

      {/* Action Buttons - Refazer e Processar */}
      {capturedImage && !showConfirmation && !isProcessing && (
        <div className="flex gap-2">
          <button
            onClick={retakePhoto}
            className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-200"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refazer</span>
          </button>
          {!showConfirmation && (
            <button
              onClick={processCapturedImage}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-2 hover:opacity-90 transition-colors ${
                isUsingAI
                  ? 'bg-purple-600 hover:bg-purple-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isUsingAI && <Brain className="w-4 h-4" />}
              <span>{isUsingAI ? 'Analisar com IA' : 'Processar'}</span>
            </button>
          )}
        </div>
      )}

      {/* Error State - OCR Failure */}
      {ocrStatus === 'error' && processedData && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm mb-2">
            Não foi possível extrair os dados da etiqueta.
          </p>
          {processedData.rawText && (
            <p className="text-xs text-gray-600 mb-2">
              Texto detectado: "{processedData.rawText.substring(0, 50)}{processedData.rawText.length > 50 ? '...' : ''}"
            </p>
          )}
          <button
            onClick={retakePhoto}
            className="w-full bg-red-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-red-700"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refazer a foto</span>
          </button>
        </div>
      )}

      {/* Error State - OCR Failed Completely */}
      {ocrStatus === 'error' && !processedData && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm mb-2">
            Ocorreu um erro ao processar a imagem.
          </p>
          <button
            onClick={retakePhoto}
            className="w-full bg-red-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-red-700"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refazer a foto</span>
          </button>
        </div>
      )}

      {/* Camera Error State */}
      {cameraStatus === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm">
            Não foi possível acessar a câmera. Verifique as permissões do navegador.
          </p>
        </div>
      )}
    </div>
  );
}