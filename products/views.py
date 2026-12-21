from decimal import Decimal
from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from .models import Product, Cart, Order, OrderItem
from .serializers import (
    ProductSerializer,
    CartSerializer,
    OrderSerializer
)

@api_view(['GET'])
def product_list(request):
    products = Product.objects.all()

    search = request.GET.get('search')
    if search:
        products = products.filter(name__icontains=search)

    category = request.GET.get('category')
    if category:
        products = products.filter(category__iexact=category)

    sort = request.GET.get('sort')
    if sort == 'price_low':
        products = products.order_by('price')
    elif sort == 'price_high':
        products = products.order_by('-price')

    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data)

@api_view(['GET', 'PUT','DELETE'])
def product_detail(request, product_id):
    try:
        product = Product.objects.get(id=product_id)
        if request.method in ['PUT', 'DELETE'] and not request.user.is_staff:
          return Response(
        {"message": "Only admins can modify products!"},
        status=status.HTTP_403_FORBIDDEN
    )

        if request.method == 'GET':
            serializer = ProductSerializer(product)
            return Response(serializer.data)

        elif request.method == 'PUT':
            serializer = ProductSerializer(
                product, data=request.data
            )
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)

            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )
        elif request.method == 'DELETE':
            product.delete()
            return Response(
                {"message": "Product deleted successfully!"},
                status=status.HTTP_200_OK
            )

    except Product.DoesNotExist:
        return Response(
            {"message": "Product not found!"},
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['GET', 'POST', 'DELETE'])
def cart_list(request):

    if not request.user.is_authenticated:
        return Response(
            {"message": "Please login first!"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    if request.method == 'GET':
        cart_items = Cart.objects.filter(user=request.user)
        serializer = CartSerializer(cart_items, many=True)
        return Response(serializer.data)

    if request.method == 'POST':
        serializer = CartSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    if request.method == 'DELETE':
        Cart.objects.filter(user=request.user).delete()

        return Response(
            {"message": "Cart cleared successfully!"},
            status=status.HTTP_200_OK
        )


@api_view(['DELETE'])
def remove_cart_item(request, cart_id):

    if not request.user.is_authenticated:
        return Response(
            {"message": "Please login first!"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    try:
        cart_item = Cart.objects.get(
            id=cart_id,
            user=request.user
        )

        cart_item.delete()

        return Response(
            {"message": "Product removed successfully!"},
            status=status.HTTP_200_OK
        )

    except Cart.DoesNotExist:
        return Response(
            {"message": "Cart item not found!"},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
def place_order(request):

    if not request.user.is_authenticated:
        return Response(
            {"message": "Please login first!"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    cart_items = Cart.objects.filter(user=request.user).select_related('product')

    if not cart_items.exists():
        return Response(
            {"message": "Your cart is empty!"},
            status=status.HTTP_400_BAD_REQUEST
        )

    with transaction.atomic():

        total = sum(
            (item.product.price * item.quantity for item in cart_items),
            Decimal('0.00')
        )

        order = Order.objects.create(
            user=request.user,
            total_amount=total
        )

        order_items = []

        for item in cart_items:
            order_items.append(
                OrderItem(
                    order=order,
                    product=item.product,
                    quantity=item.quantity,
                    price=item.product.price
                )
            )

        OrderItem.objects.bulk_create(order_items)

        cart_items.delete()

    serializer = OrderSerializer(order)

    return Response(
        {
            "message": "Order placed successfully!",
            "order": serializer.data
        },
        status=status.HTTP_201_CREATED
    )
@api_view(['GET'])
def order_history(request):

    if not request.user.is_authenticated:
        return Response(
            {"message": "Please login first!"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    orders = Order.objects.filter(
        user=request.user
    ).order_by('-created_at')

    serializer = OrderSerializer(orders, many=True)

    return Response(serializer.data)
@api_view(['POST'])
def cancel_order(request, order_id):

    if not request.user.is_authenticated:
        return Response(
            {"message": "Please login first!"},
            status=status.HTTP_401_UNAUTHORIZED
        )

    try:
        order = Order.objects.get(
            id=order_id,
            user=request.user
        )
    except Order.DoesNotExist:
        return Response(
            {"message": "Order not found!"},
            status=status.HTTP_404_NOT_FOUND
        )

    if order.status not in ['Pending', 'Processing']:
        return Response(
            {"message": "This order cannot be cancelled!"},
            status=status.HTTP_400_BAD_REQUEST
        )

    order.status = 'Cancelled'
    order.save()

    return Response(
        {"message": "Order cancelled successfully!"},
        status=status.HTTP_200_OK
    )