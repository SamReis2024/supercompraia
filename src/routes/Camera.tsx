import { useState, useEffect } from 'react';
import { Camera as CameraIcon, RefreshCw, Check, X } from 'lucide-react';
import { useProducts, useAddProduct, useAddToCart } from '../hooks';
import { processImage } from '../services/ocrService';
import { CameraStatus, OCRStatus, LabelData } from '../types';
import LabelForm from '../components/LabelForm';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/calculations';
import { toast } from 'react-hot-toast';

export default function Camera() {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [ocrStatus, setOcrStatus] = useState<OCRStatus>('idle');
  const [capturedImage, setCapturedImage] = useState<File | null>(null);
  const [processedData, setProcessedData] = useState<LabelData | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const addProduct = useAddProduct();
  const addToCart = useAddToCart();

  // Verificar permissão da câmera
  useEffect(() => {
    checkCameraPermission();
  }, []);

  const checkCameraPermission = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        toast.error('Câmera não suportada neste navegador');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.getTracks().forEach(track => track.stop());
      setCameraStatus('ready');
    } catch (error) {
      console.error('Erro ao acessar câmera:', error);
      toast.error('Precisamos permissão para usar a câmera');
      setCameraStatus('error');
    }
  };

  const captureImage = async () => {
    if (cameraStatus === 'capturing' || cameraStatus === 'processing') return;

    setCameraStatus('capturing');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      await new Promise(resolve => setTimeout(resolve, 500));

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], 'label.jpg', { type: 'image/jpeg', lastModified: Date.now() });
            setCapturedImage(file);
            stream.getTracks().forEach(track => track.stop());
            setCameraStatus('ready');
          }
        }, 'image/jpeg', 0.85);
      }
    } catch (error) {
      console.error('Erro ao capturar imagem:', error);
      toast.error('Erro ao capturar imagem');
      setCameraStatus('ready');
    }
  };

  const processCapturedImage = async () => {
    if (!capturedImage) return;

    setOcrStatus('processing');

    try {
      const data = await processImage(capturedImage, (m) => {
        console.log(`OCR: ${m.status} - ${Math.round(m.progress * 100)}%`);
      });

      setProcessedData(data);
      setShowConfirmation(true);
      setOcrStatus('completed');
      toast.success('Imagem processada com sucesso!');
    } catch (error: any) {
      console.error('Erro no processamento:', error);
      toast.error(error.message || 'Erro ao processar imagem');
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

  const handleRetake = () => {
    setCapturedImage(null);
    setProcessedData(null);
    setShowConfirmation(false);
  };

  const isProcessing = cameraStatus === 'capturing' || ocrStatus === 'processing';

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Leitor de Etiquetas</h2>

      {/* Camera View */}
      {!capturedImage && !showConfirmation && (
        <div className="bg-gray-100 rounded-lg h-64 flex items-center justify-center">
          {cameraStatus === 'ready' ? (
            <div className="text-center space-y-3">
              <CameraIcon className="w-12 h-12 text-gray-400 mx-auto" />
              <p className="text-gray-600">Pronto para capturar</p>
            </div>
          ) : (
            <LoadingSpinner text={cameraStatus === 'error' ? 'Câmera não disponível' : 'Aguardando...'} />
          )}
        </div>
      )}

      {/* Capture Button */}
      {!capturedImage && !showConfirmation && (
        <button
          onClick={captureImage}
          disabled={cameraStatus !== 'ready' || isProcessing}
          className="w-full bg-blue-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <CameraIcon className="w-5 h-5" />
          <span>Capturar Imagem</span>
        </button>
      )}

      {/* Processing View */}
      {capturedImage && !showConfirmation && ocrStatus === 'processing' && (
        <div className="space-y-4">
          <LoadingSpinner text="Processando imagem..." />
          <img
            src={URL.createObjectURL(capturedImage)}
            alt="Preview da imagem capturada"
            className="w-full h-64 object-cover rounded-lg"
          />
        </div>
      )}

      {/* Processed Image Preview */}
      {capturedImage && !showConfirmation && ocrStatus === 'completed' && processedData && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg p-4">
            <img
              src={URL.createObjectURL(capturedImage)}
              alt="Preview da imagem"
              className="w-full h-48 object-cover rounded-lg mb-3"
            />
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-sm text-gray-600 mb-1">Texto detectado:</p>
              <p className="text-sm font-mono">{processedData.rawText}</p>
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

      {/* Action Buttons */}
      {(capturedImage || showConfirmation) && !isProcessing && (
        <div className="flex gap-2">
          <button
            onClick={handleRetake}
            className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-200"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refazer</span>
          </button>
          {!showConfirmation && capturedImage && (
            <button
              onClick={processCapturedImage}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700"
            >
              <span>Processar</span>
            </button>
          )}
        </div>
      )}

      {/* Error State */}
      {ocrStatus === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm">
            Ocorreu um erro ao processar a imagem. Tente novamente.
          </p>
        </div>
      )}
    </div>
  );
}